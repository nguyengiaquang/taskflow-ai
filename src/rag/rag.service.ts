import prisma from '../config/prisma';
import { ApiError } from '../utils/apiError';
import { ChunkingService } from './chunking.service';
import { EmbeddingService } from './embedding.service';
import { VectorStoreService } from './vectorStore.service';
import { ScopeFilter, SearchRelevantChunksResult } from './rag.types';
import { UserSettingsService } from '../services/userSettings.service';
import { GoogleGenerativeAI } from '@google/generative-ai';

export class RagService {
  /**
   * Lập chỉ mục Vector (Index) cho ghi chú của một Task cụ thể
   */
  static async indexTaskNote(taskId: number, userId?: number) {
    // 1. Lấy thông tin Task cùng Note và quan hệ Tag, Group
    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        note: true,
        tag: {
          include: {
            group: true,
          },
        },
      },
    });

    if (!task) {
      throw ApiError.notFound(`Không tìm thấy công việc với ID = ${taskId}`);
    }

    if (!task.note) {
      throw ApiError.badRequest(`Công việc '${task.title}' chưa có ghi chú để lập chỉ mục`);
    }

    // 2. Trích xuất nội dung văn bản từ content_text và content_json
    const rawText = ChunkingService.extractTextFromNote(
      task.note.content_text,
      task.note.content_json
    );

    if (!rawText.trim()) {
      // Nếu không có nội dung, xóa chunks cũ và đánh dấu đã indexed
      await VectorStoreService.deleteChunksByTaskId(taskId);
      await prisma.note.update({
        where: { id: task.note.id },
        data: { is_indexed: true },
      });

      return {
        task_id: taskId,
        task_title: task.title,
        chunks_created: 0,
        message: 'Ghi chú không có nội dung văn bản để lập chỉ mục',
      };
    }

    // 3. Tách thành các đoạn ngắn (chunks ~ 300-500 từ)
    const metadataPrefix = `[Công việc: ${task.title}]${
      task.tag ? ` [Nhãn: ${task.tag.name}]` : ''
    }${task.tag?.group ? ` [Nhóm: ${task.tag.group.name}]` : ''}`;

    const textChunks = ChunkingService.createChunks(rawText, metadataPrefix, {
      minWords: 300,
      maxWords: 500,
      overlapWords: 40,
    });

    if (textChunks.length === 0) {
      return {
        task_id: taskId,
        task_title: task.title,
        chunks_created: 0,
        message: 'Không tạo được đoạn văn bản nào',
      };
    }

    // 4. Gọi Gemini Embedding API để chuyển các chunks thành Vector
    const embeddings = await EmbeddingService.embedBatch(textChunks, userId);

    // 5. Chuẩn bị dữ liệu lưu vào database
    const chunkData = textChunks.map((contentChunk, index) => ({
      task_id: taskId,
      tag_id: task.tag_id ?? null,
      group_id: task.tag?.group_id ?? null,
      task_title: task.title,
      content_chunk: contentChunk,
      embedding: embeddings[index],
    }));

    // 6. Xóa các chunks cũ và lưu các chunks mới trong Transaction
    await prisma.$transaction(async (tx) => {
      await tx.documentChunk.deleteMany({
        where: { task_id: taskId },
      });

      for (const item of chunkData) {
        await tx.documentChunk.create({
          data: item,
        });
      }

      // Đánh dấu cờ is_indexed = true
      await tx.note.update({
        where: { id: task.note!.id },
        data: { is_indexed: true },
      });
    });

    return {
      task_id: taskId,
      task_title: task.title,
      chunks_created: chunkData.length,
      message: `Đã lập chỉ mục thành công ${chunkData.length} đoạn vector cho công việc`,
    };
  }

  /**
   * Lập chỉ mục cho tất cả các ghi chú đang có cờ is_indexed = false
   */
  static async indexAllPendingNotes() {
    const pendingNotes = await prisma.note.findMany({
      where: { is_indexed: false },
      select: { task_id: true },
    });

    let indexedCount = 0;
    let totalChunks = 0;
    const errors: { task_id: number; error: string }[] = [];

    for (const note of pendingNotes) {
      try {
        const result = await this.indexTaskNote(note.task_id);
        indexedCount++;
        totalChunks += result.chunks_created;
      } catch (err: any) {
        errors.push({
          task_id: note.task_id,
          error: err?.message || 'Lỗi không xác định',
        });
      }
    }

    return {
      total_pending_notes: pendingNotes.length,
      successfully_indexed_notes: indexedCount,
      total_chunks_created: totalChunks,
      errors: errors.length > 0 ? errors : undefined,
    };
  }

  /**
   * Search Engine: Truy vấn các đoạn tương đồng cao nhất
   * - Chuyển query thành Vector Embedding
   * - Lọc theo Scope (all, tag, group, task)
   * - Trả về Top 3 - 5 Chunks có điểm tương đồng Cosine cao nhất
   */
  static async searchRelevantChunks(
    query: string,
    scopeFilter: ScopeFilter = { scope: 'all' },
    topK = 5,
    userId?: number
  ): Promise<SearchRelevantChunksResult> {
    if (!query || !query.trim()) {
      throw ApiError.badRequest('Câu hỏi truy vấn (query) không được để trống');
    }

    // 1. Chuyển câu hỏi của người dùng thành Vector Embedding
    const queryEmbedding = await EmbeddingService.embedText(query.trim(), userId);

    // 2. Tìm kiếm các Chunks tương đồng trong Database của người dùng
    const results = await VectorStoreService.searchChunks({
      queryEmbedding,
      scopeFilter,
      topK,
      minSimilarity: 0.05, // Lọc bỏ các kết quả hoàn toàn không liên quan
      userId,
    });

    return {
      query: query.trim(),
      scope_filter: scopeFilter,
      top_k: topK,
      total_chunks_matched: results.length,
      results,
    };
  }

  /**
   * Trợ lý AI Hỏi - Đáp (RAG Chat with Multi-turn History, Persona & Task Awareness)
   */
  static async chatWithAi(
    query: string,
    scopeFilter: ScopeFilter = { scope: 'all' },
    history: Array<{ role: string; content: string }> = [],
    userId?: number
  ) {
    if (!query || !query.trim()) {
      throw ApiError.badRequest('Câu hỏi không được để trống');
    }

    // 1. Trích xuất ngữ cảnh ghi chú liên quan qua Vector Search
    const searchResult = await this.searchRelevantChunks(query, scopeFilter, 4, userId);
    const relevantChunks = searchResult.results;

    // 2. Lấy bối cảnh danh sách công việc Workspace hiện tại của người dùng (Task Awareness)
    let activeTasksSummary = '';
    try {
      if (userId !== undefined) {
        const userTasks = await prisma.task.findMany({
          where: { user_id: userId },
          select: {
            id: true,
            title: true,
            status: true,
            tag: { select: { name: true, group: { select: { name: true } } } },
          },
          orderBy: { updated_at: 'desc' },
          take: 15,
        });

        if (userTasks.length > 0) {
          activeTasksSummary =
            '\n\n[DANH SÁCH CÔNG VIỆC TRONG WORKSPACE HIỆN TẠI CỦA BẠN]:\n' +
            userTasks
              .map(
                (t, idx) =>
                  `${idx + 1}. [Trạng thái: ${t.status.toUpperCase()}] ${t.title}${
                    t.tag ? ` (Nhãn: ${t.tag.name}${t.tag.group ? ` / Nhóm: ${t.tag.group.name}` : ''})` : ''
                  }`
              )
              .join('\n');
        }
      }
    } catch (e) {
      console.warn('⚠️ Không thể tải danh sách tasks tóm tắt cho AI:', e);
    }

    // 3. Lấy cấu hình AI và System Instruction của người dùng
    const userSettings = await UserSettingsService.getSettings(userId);
    const geminiKey = userSettings.gemini_api_key?.trim();
    const systemInstruction =
      userSettings.system_instruction?.trim() ||
      'Bạn là trợ lý AI thông minh quản lý công việc và dự án TaskFlow AI. Hãy trả lời súc tích, thực tế và hữu ích.';

    // 4. Chuẩn bị ngữ cảnh từ các tài liệu ghi chú
    const contextText =
      relevantChunks.length > 0
        ? relevantChunks
            .map(
              (c, i) =>
                `--- Ghi chú ${i + 1} (Công việc: "${c.task_title || 'N/A'}", Độ khớp: ${((c.similarity_score ?? 0) * 100).toFixed(0)}%) ---\n${c.content_chunk}`
            )
            .join('\n\n')
        : 'Không tìm thấy ghi chú công việc nào có liên quan trực tiếp.';

    // 5. Chuẩn bị lịch sử hội thoại nhiều lượt (Multi-turn History)
    // Quy tắc Gemini: Bắt đầu bằng 'user', luân phiên 'user' -> 'model', không có 2 lượt cùng role liên tiếp, và kết thúc bằng 'model' trước khi gọi chatSession.sendMessage(query)
    const rawHistory = (history || [])
      .filter((h) => h.content && h.content.trim())
      .slice(-8);

    const cleanHistory: Array<{ role: 'user' | 'model'; parts: [{ text: string }] }> = [];
    for (const h of rawHistory) {
      const role = h.role === 'user' ? 'user' : 'model';
      const text = h.content.trim();
      if (!text) continue;

      if (cleanHistory.length === 0) {
        // Lịch sử chat của Gemini bắt buộc phải bắt đầu bằng 'user'
        if (role === 'user') {
          cleanHistory.push({ role: 'user', parts: [{ text }] });
        }
      } else {
        const last = cleanHistory[cleanHistory.length - 1];
        if (last.role === role) {
          last.parts[0].text += `\n\n${text}`;
        } else {
          cleanHistory.push({ role, parts: [{ text }] });
        }
      }
    }

    // Đảm bảo lượt cuối cùng trong cleanHistory là 'model' để chatSession.sendMessage(query) là lượt 'user' tiếp theo
    if (cleanHistory.length > 0 && cleanHistory[cleanHistory.length - 1].role === 'user') {
      cleanHistory.pop();
    }

    // 6. Nếu có API key hợp lệ -> Gọi mô hình Gemini khả dụng
    if (geminiKey && geminiKey.length > 10 && !geminiKey.startsWith('AIzaSyDemoKeyMock')) {
      const activeModelName = await UserSettingsService.getAvailableGenerativeModel(geminiKey);
      const candidates = Array.from(
        new Set([
          activeModelName,
          'gemini-flash-lite-latest',
          'gemini-3.6-flash',
          'gemini-3.5-flash-lite',
          'gemini-3.1-flash-lite',
          'gemini-3-flash-preview',
          'gemma-4-26b-a4b-it',
        ].filter(Boolean))
      );

      const genAI = new GoogleGenerativeAI(geminiKey);
      for (const mName of candidates) {
        try {
          const model = genAI.getGenerativeModel({
            model: mName,
            systemInstruction: `${systemInstruction}

QUY TẮC PHẢN HỒI:
1. Bạn là trợ lý TaskFlow AI thông minh, linh hoạt, thân thiện và hữu ích.
2. Bạn có quyền truy cập vào 'Ngữ cảnh ghi chú công việc' và 'Danh sách công việc trong Workspace' được cung cấp bên dưới. Hãy ưu tiên trích dẫn dẫn chứng khi người dùng hỏi về công việc, tiến độ hoặc ghi chú.
3. Nếu người dùng hỏi câu hỏi chung, chào hỏi, tư vấn kỹ thuật hoặc câu hỏi mở ngoài tài liệu, bạn HÃY TRẢ LỜI ĐẦY ĐỦ, sáng tạo, nhiệt tình và tự nhiên theo kiến thức của bạn (tuyệt đối không từ chối trả lời chỉ vì câu hỏi không có trong ghi chú).
4. Định dạng câu trả lời bằng Markdown rõ ràng, dễ đọc (tiêu đề, in đậm, danh sách gạch đầu dòng, code block với tên ngôn ngữ nếu có mã nguồn).`,
          });

          const currentPromptWithContext = `[NGỮ CẢNH TÀI LIỆU VÀ CÔNG VIỆC]:\n${contextText}${activeTasksSummary}\n\n[CÂU HỎI CỦA NGƯỜI DÙNG]:\n${query}`;

          let answer = '';
          if (cleanHistory.length > 0) {
            const chatSession = model.startChat({ history: cleanHistory });
            const response = await chatSession.sendMessage(currentPromptWithContext);
            answer = response.response.text();
          } else {
            const response = await model.generateContent(currentPromptWithContext);
            answer = response.response.text();
          }

          return {
            answer,
            relevant_chunks: relevantChunks,
            used_gemini: true,
            model: mName,
          };
        } catch (err: any) {
          console.warn(`⚠️ Lỗi gọi Gemini model ${mName}:`, err?.message || err);
        }
      }
    }

    // 7. Fallback nếu chưa cấu hình Gemini API Key hoặc Key lỗi (Offline Local Engine)
    let fallbackAnswer = '';
    const queryLower = query.toLowerCase();

    // Nhận diện chào hỏi / câu hỏi giới thiệu
    const isGreeting =
      queryLower.includes('chào') ||
      queryLower.includes('hello') ||
      queryLower.includes('hi ') ||
      queryLower === 'hi' ||
      queryLower.includes('bạn là ai') ||
      queryLower.includes('giới thiệu') ||
      queryLower.includes('ai đó');

    // Nhận diện câu hỏi danh sách / công việc
    const isTaskListingQuery =
      queryLower.includes('danh sách') ||
      queryLower.includes('công việc') ||
      queryLower.includes('task') ||
      queryLower.includes('làm gì') ||
      queryLower.includes('hôm nay') ||
      queryLower.includes('tiến độ') ||
      queryLower.includes('kế hoạch');

    // Nhận diện câu hỏi trợ giúp / hướng dẫn
    const isHelpQuery =
      queryLower.includes('hướng dẫn') ||
      queryLower.includes('làm sao') ||
      queryLower.includes('cách') ||
      queryLower.includes('giúp');

    if (relevantChunks.length > 0) {
      const summaries = relevantChunks
        .map((c, i) => {
          const matchPercent = (((c.similarity_score ?? 0)) * 100).toFixed(0);
          return `### 📌 ${i + 1}. Công việc: **${c.task_title || 'Ghi chú'}** *(Độ khớp: ${matchPercent}%)*\n${c.content_chunk.trim()}`;
        })
        .join('\n\n---\n\n');

      fallbackAnswer = `🔍 **Kết quả trích xuất ngữ cảnh từ ghi chú công việc của bạn:**\n\n${summaries}${
        activeTasksSummary ? `\n\n---\n📋 **Tóm tắt công việc Workspace:**\n${activeTasksSummary.trim()}` : ''
      }\n\n---\n> 💡 **Chế độ Tri thức Cục bộ (Offline RAG Engine):** Hệ thống trích xuất chính xác tài liệu từ cơ sở dữ liệu nội bộ qua vector tương đồng Cosine mà không cần gửi dữ liệu ra bên ngoài. Để kích hoạt năng lực suy luận tự do, diễn giải chi tiết và trò chuyện theo phong cách Persona bạn chọn, hãy thêm **Gemini API Key** trong phần **Cài đặt**.`;
    } else if (isGreeting) {
      fallbackAnswer = `Xin chào bạn! Tôi là **Trợ lý AI của TaskFlow AI** 🚀.\n\nTôi có thể hỗ trợ bạn:\n- 📋 **Quản lý & theo dõi tiến độ công việc** trong Workspace.\n- 🔍 **Tìm kiếm & trích xuất tri thức** từ các ghi chú cá nhân của bạn.\n- ⚡ **Lập kế hoạch & phân rã công việc** logic.${
        activeTasksSummary ? `\n\n---\n📋 **Các công việc hiện tại trong Workspace của bạn:**\n${activeTasksSummary.trim()}` : ''
      }\n\n> 💡 Bạn có thể hỏi tôi bất kỳ điều gì về danh sách công việc hoặc ghi chú của bạn!`;
    } else if (isTaskListingQuery && activeTasksSummary) {
      fallbackAnswer = `📋 **Danh sách các công việc hiện tại trong Workspace của bạn:**\n${activeTasksSummary.trim()}\n\n---\n> 💡 Bạn có thể bấm vào từng công việc để xem chi tiết hoặc hỏi tôi thêm về nội dung ghi chú của task!`;
    } else if (isHelpQuery) {
      fallbackAnswer = `💡 **Hướng dẫn tương tác với TaskFlow AI:**\n\n1. **Quản lý công việc**: Bạn có thể hỏi *"Danh sách công việc của tôi"*, *"Hôm nay cần làm gì?"* để xem tiến độ các task.\n2. **Tìm kiếm ghi chú (RAG)**: Nhập câu hỏi liên quan đến nội dung bạn đã lưu trong phần ghi chú của task, hệ thống vector 768D sẽ tự động trích xuất đoạn văn bản tương ứng.\n3. **Kích hoạt Gemini AI**: Để trò chuyện linh hoạt và suy luận tự do theo phong cách riêng, hãy vào mục **Cài đặt** và nhập Gemini API Key của bạn.${
        activeTasksSummary ? `\n\n---\n📋 **Các công việc hiện tại trong Workspace:**\n${activeTasksSummary.trim()}` : ''
      }`;
    } else {
      fallbackAnswer = `Tôi đã nhận được câu hỏi của bạn: *"${query}"*.\n\n${
        activeTasksSummary
          ? `Trong cơ sở dữ liệu ghi chú hiện tại chưa có thông tin chi tiết trùng khớp, tuy nhiên đây là các công việc hiện có trong Workspace của bạn:\n${activeTasksSummary.trim()}\n\n`
          : 'Hệ thống chưa tìm thấy ghi chú hoặc công việc nào liên quan trực tiếp trong phạm vi tìm kiếm hiện tại.\n\n'
      }*Gợi ý:*\n- Bạn có thể hỏi về danh sách công việc, tiến độ hoặc nội dung các task cụ thể.\n- Nếu bạn đã thêm ghi chú mới, hãy mở task đó và bấm *"Index lại Vector"* để cập nhật tri thức.\n- Thêm **Gemini API Key** trong phần **Cài đặt** để kích hoạt trí tuệ nhân tạo toàn năng giải đáp mọi câu hỏi ngoài phạm vi ghi chú.`;
    }

    return {
      answer: fallbackAnswer,
      relevant_chunks: relevantChunks,
      used_gemini: false,
    };
  }

  /**
   * Lấy thông tin thống kê trạng thái Vector DB và RAG
   */
  static async getRagStatus() {
    const totalChunks = await prisma.documentChunk.count();
    const totalNotes = await prisma.note.count();
    const indexedNotes = await prisma.note.count({ where: { is_indexed: true } });
    const pendingNotes = await prisma.note.count({ where: { is_indexed: false } });

    return {
      vector_database: {
        total_chunks: totalChunks,
        embedding_model: 'text-embedding-004',
        embedding_dimension: 768,
      },
      notes_status: {
        total_notes: totalNotes,
        indexed_notes: indexedNotes,
        pending_notes: pendingNotes,
      },
    };
  }
}
