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
   * Trợ lý AI Hỏi - Đáp (RAG Chat with Persona & System Instruction)
   */
  static async chatWithAi(
    query: string,
    scopeFilter: ScopeFilter = { scope: 'all' },
    userId?: number
  ) {
    if (!query || !query.trim()) {
      throw ApiError.badRequest('Câu hỏi không được để trống');
    }

    // 1. Trích xuất ngữ cảnh liên quan từ cơ sở dữ liệu
    const searchResult = await this.searchRelevantChunks(query, scopeFilter, 4, userId);
    const relevantChunks = searchResult.results;

    // 2. Lấy cấu hình AI và System Instruction của người dùng
    const userSettings = await UserSettingsService.getSettings(userId);
    const geminiKey = userSettings.gemini_api_key?.trim();
    const systemInstruction =
      userSettings.system_instruction?.trim() ||
      'Bạn là trợ lý AI thông minh quản lý công việc và dự án TaskFlow AI. Hãy trả lời súc tích, thực tế và hữu ích.';

    // 3. Chuẩn bị ngữ cảnh từ các tài liệu ghi chú
    const contextText =
      relevantChunks.length > 0
        ? relevantChunks
            .map(
              (c, i) =>
                `--- Ghi chú ${i + 1} (Công việc: ${c.task_title || 'N/A'}, Độ khớp ngữ nghĩa: ${(c.similarity_score * 100).toFixed(0)}%) ---\n${c.content_chunk}`
            )
            .join('\n\n')
        : 'Không tìm thấy ghi chú công việc nào có liên quan trong cơ sở dữ liệu.';

    // 4. Nếu có API key hợp lệ -> Gọi mô hình Gemini khả dụng
    if (geminiKey && geminiKey.length > 10 && !geminiKey.startsWith('AIzaSyDemoKeyMock')) {
      const activeModelName = await UserSettingsService.getAvailableGenerativeModel(geminiKey);
      const candidates = Array.from(
        new Set([
          activeModelName,
          'gemini-2.5-flash',
          'gemini-2.0-flash',
          'gemini-flash-latest',
          'gemini-1.5-flash-latest',
          'gemini-1.5-flash',
          'gemini-pro',
        ].filter(Boolean))
      );

      const genAI = new GoogleGenerativeAI(geminiKey);
      for (const mName of candidates) {
        try {
          const model = genAI.getGenerativeModel({
            model: mName,
            systemInstruction: `${systemInstruction}\n\nHƯỚNG DẪN BẮT BUỘC:\n- Hãy ưu tiên sử dụng thông tin từ 'Ngữ cảnh ghi chú công việc' được cung cấp bên dưới.\n- Nếu thông tin trong ghi chú đủ để giải đáp, hãy tóm tắt và dẫn chứng rõ ràng.\n- Định dạng câu trả lời bằng Markdown đẹp mắt, có bullet points nếu thích hợp.`,
          });

          const prompt = `Ngữ cảnh ghi chú công việc của tôi:\n${contextText}\n\nCâu hỏi của tôi:\n${query}`;
          const response = await model.generateContent(prompt);
          const answer = response.response.text();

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

    // 5. Fallback nếu chưa cấu hình Gemini API Key hoặc Key lỗi
    let fallbackAnswer = '';
    if (relevantChunks.length > 0) {
      fallbackAnswer = `Dựa trên ghi chú trong công việc **"${relevantChunks[0].task_title}"**, hệ thống tìm thấy nội dung liên quan:\n\n> ${relevantChunks[0].content_chunk.slice(0, 300)}...\n\n*(💡 Bạn hãy thêm Gemini API Token trong phần **Cài đặt** để trợ lý AI phân tích và giải đáp thông minh hơn)*`;
    } else {
      fallbackAnswer = `Hệ thống chưa tìm thấy ghi chú nào trực tiếp liên quan đến câu hỏi "${query}".\n\n*(💡 Hãy thêm Gemini API Token trong phần **Cài đặt** để AI có thể trò chuyện và phân tích linh hoạt hơn)*`;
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
