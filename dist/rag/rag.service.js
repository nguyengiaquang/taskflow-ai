"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RagService = void 0;
const prisma_1 = __importDefault(require("../config/prisma"));
const apiError_1 = require("../utils/apiError");
const chunking_service_1 = require("./chunking.service");
const embedding_service_1 = require("./embedding.service");
const vectorStore_service_1 = require("./vectorStore.service");
class RagService {
    /**
     * Lập chỉ mục Vector (Index) cho ghi chú của một Task cụ thể
     */
    static async indexTaskNote(taskId) {
        // 1. Lấy thông tin Task cùng Note và quan hệ Tag, Group
        const task = await prisma_1.default.task.findUnique({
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
            throw apiError_1.ApiError.notFound(`Không tìm thấy công việc với ID = ${taskId}`);
        }
        if (!task.note) {
            throw apiError_1.ApiError.badRequest(`Công việc '${task.title}' chưa có ghi chú để lập chỉ mục`);
        }
        // 2. Trích xuất nội dung văn bản từ content_text và content_json
        const rawText = chunking_service_1.ChunkingService.extractTextFromNote(task.note.content_text, task.note.content_json);
        if (!rawText.trim()) {
            // Nếu không có nội dung, xóa chunks cũ và đánh dấu đã indexed
            await vectorStore_service_1.VectorStoreService.deleteChunksByTaskId(taskId);
            await prisma_1.default.note.update({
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
        const metadataPrefix = `[Công việc: ${task.title}]${task.tag ? ` [Nhãn: ${task.tag.name}]` : ''}${task.tag?.group ? ` [Nhóm: ${task.tag.group.name}]` : ''}`;
        const textChunks = chunking_service_1.ChunkingService.createChunks(rawText, metadataPrefix, {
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
        const embeddings = await embedding_service_1.EmbeddingService.embedBatch(textChunks);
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
        await prisma_1.default.$transaction(async (tx) => {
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
                where: { id: task.note.id },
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
        const pendingNotes = await prisma_1.default.note.findMany({
            where: { is_indexed: false },
            select: { task_id: true },
        });
        let indexedCount = 0;
        let totalChunks = 0;
        const errors = [];
        for (const note of pendingNotes) {
            try {
                const result = await this.indexTaskNote(note.task_id);
                indexedCount++;
                totalChunks += result.chunks_created;
            }
            catch (err) {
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
    static async searchRelevantChunks(query, scopeFilter = { scope: 'all' }, topK = 5) {
        if (!query || !query.trim()) {
            throw apiError_1.ApiError.badRequest('Câu hỏi truy vấn (query) không được để trống');
        }
        // 1. Chuyển câu hỏi của người dùng thành Vector Embedding
        const queryEmbedding = await embedding_service_1.EmbeddingService.embedText(query.trim());
        // 2. Tìm kiếm các Chunks tương đồng trong Database
        const results = await vectorStore_service_1.VectorStoreService.searchChunks({
            queryEmbedding,
            scopeFilter,
            topK,
            minSimilarity: 0.05, // Lọc bỏ các kết quả hoàn toàn không liên quan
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
     * Lấy thông tin thống kê trạng thái Vector DB và RAG
     */
    static async getRagStatus() {
        const totalChunks = await prisma_1.default.documentChunk.count();
        const totalNotes = await prisma_1.default.note.count();
        const indexedNotes = await prisma_1.default.note.count({ where: { is_indexed: true } });
        const pendingNotes = await prisma_1.default.note.count({ where: { is_indexed: false } });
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
exports.RagService = RagService;
