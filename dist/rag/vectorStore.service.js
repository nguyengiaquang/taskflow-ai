"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.VectorStoreService = void 0;
const prisma_1 = __importDefault(require("../config/prisma"));
class VectorStoreService {
    /**
     * Tính toán độ tương đồng Cosine giữa 2 vector
     */
    static cosineSimilarity(vecA, vecB) {
        if (!vecA || !vecB || vecA.length === 0 || vecB.length === 0) {
            return 0;
        }
        const minLen = Math.min(vecA.length, vecB.length);
        let dotProduct = 0;
        let normA = 0;
        let normB = 0;
        for (let i = 0; i < minLen; i++) {
            dotProduct += vecA[i] * vecB[i];
            normA += vecA[i] * vecA[i];
            normB += vecB[i] * vecB[i];
        }
        if (normA === 0 || normB === 0) {
            return 0;
        }
        const similarity = dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
        // Giới hạn trong khoảng [-1, 1]
        return Math.max(-1, Math.min(1, similarity));
    }
    /**
     * Lưu các Document Chunks và Vector Embedding vào Database
     */
    static async saveChunks(chunks) {
        if (chunks.length === 0)
            return [];
        // Tạo các record DocumentChunk
        const created = await Promise.all(chunks.map((chunk) => prisma_1.default.documentChunk.create({
            data: {
                task_id: chunk.task_id,
                tag_id: chunk.tag_id ?? null,
                group_id: chunk.group_id ?? null,
                task_title: chunk.task_title ?? null,
                content_chunk: chunk.content_chunk,
                embedding: chunk.embedding,
            },
        })));
        return created;
    }
    /**
     * Xóa tất cả các chunks của 1 task
     */
    static async deleteChunksByTaskId(taskId) {
        return prisma_1.default.documentChunk.deleteMany({
            where: { task_id: taskId },
        });
    }
    /**
     * Tìm kiếm các chunks có độ tương đồng cao nhất khớp với Scope đã chọn
     */
    static async searchChunks(params) {
        const { queryEmbedding, scopeFilter = {}, topK = 5, minSimilarity = 0.0 } = params;
        // Xây dựng điều kiện lọc theo Scope
        const where = {};
        const scope = scopeFilter.scope || 'all';
        if (scope === 'task' && scopeFilter.task_id) {
            where.task_id = scopeFilter.task_id;
        }
        else if (scope === 'tag' && scopeFilter.tag_id) {
            where.tag_id = scopeFilter.tag_id;
        }
        else if (scope === 'group' && scopeFilter.group_id) {
            where.group_id = scopeFilter.group_id;
        }
        // Truy vấn tất cả chunks thỏa mãn điều kiện lọc
        const candidateChunks = await prisma_1.default.documentChunk.findMany({
            where,
            select: {
                id: true,
                task_id: true,
                tag_id: true,
                group_id: true,
                task_title: true,
                content_chunk: true,
                embedding: true,
                created_at: true,
            },
        });
        if (candidateChunks.length === 0) {
            return [];
        }
        // Tính Cosine Similarity cho từng chunk
        const scoredChunks = candidateChunks
            .map((chunk) => {
            const similarity = this.cosineSimilarity(queryEmbedding, chunk.embedding);
            return {
                id: chunk.id,
                task_id: chunk.task_id,
                tag_id: chunk.tag_id,
                group_id: chunk.group_id,
                task_title: chunk.task_title,
                content_chunk: chunk.content_chunk,
                similarity_score: Number(similarity.toFixed(4)),
                created_at: chunk.created_at,
            };
        })
            .filter((chunk) => chunk.similarity_score >= minSimilarity);
        // Sắp xếp giảm dần theo điểm tương đồng
        scoredChunks.sort((a, b) => b.similarity_score - a.similarity_score);
        // Lấy Top K kết quả
        return scoredChunks.slice(0, topK);
    }
}
exports.VectorStoreService = VectorStoreService;
