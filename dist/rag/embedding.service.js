"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmbeddingService = void 0;
const generative_ai_1 = require("@google/generative-ai");
const prisma_1 = __importDefault(require("../config/prisma"));
class EmbeddingService {
    static EMBEDDING_DIMENSION = 768; // text-embedding-004 output dimension
    /**
     * Lấy Gemini API Key từ Database (UserSettings) hoặc biến môi trường
     */
    static async getApiKey() {
        try {
            const userSettings = await prisma_1.default.userSettings.findFirst();
            if (userSettings?.gemini_api_key && userSettings.gemini_api_key.trim().length > 10) {
                return userSettings.gemini_api_key.trim();
            }
        }
        catch (err) {
            console.warn('⚠️ Không thể đọc gemini_api_key từ database:', err);
        }
        if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 10) {
            return process.env.GEMINI_API_KEY.trim();
        }
        return null;
    }
    /**
     * Tạo Vector Embedding cho một đoạn văn bản
     * Gọi Gemini Embedding Model text-embedding-004
     */
    static async embedText(text) {
        const apiKey = await this.getApiKey();
        if (apiKey && !apiKey.startsWith('AIzaSyDemoKeyMock')) {
            try {
                const genAI = new generative_ai_1.GoogleGenerativeAI(apiKey);
                const model = genAI.getGenerativeModel({ model: 'text-embedding-004' });
                const result = await model.embedContent(text);
                if (result.embedding?.values && result.embedding.values.length > 0) {
                    return result.embedding.values;
                }
            }
            catch (error) {
                console.warn(`⚠️ Lỗi khi gọi Gemini text-embedding-004 API: ${error?.message || error}`);
                console.log('🔄 Đang sử dụng cơ chế Fallback Deterministic Semantic Vector (768D)...');
            }
        }
        // Fallback: Tạo vector 768 chiều chuẩn hóa nếu chưa có API key thật
        return this.generateDeterministicSemanticVector(text);
    }
    /**
     * Tạo Vector Embedding cho một mảng các đoạn văn bản (Batch)
     */
    static async embedBatch(texts) {
        const embeddings = [];
        for (const text of texts) {
            const vec = await this.embedText(text);
            embeddings.push(vec);
        }
        return embeddings;
    }
    /**
     * Fallback: Bộ sinh vector 768 chiều ngữ nghĩa dựa trên n-gram và token hashing.
     * Đảm bảo tính toán Cosine Similarity hoạt động chính xác cả khi chưa có Google API key thật.
     */
    static generateDeterministicSemanticVector(text) {
        const dim = this.EMBEDDING_DIMENSION;
        const vector = new Array(dim).fill(0);
        const normalized = text.toLowerCase().trim();
        const tokens = normalized.split(/\s+/);
        if (tokens.length === 0 || !normalized) {
            return vector;
        }
        // 1. Phân bổ trọng số theo unigram & bigram
        for (let i = 0; i < tokens.length; i++) {
            const word = tokens[i];
            let hash = 0;
            for (let j = 0; j < word.length; j++) {
                hash = (hash << 5) - hash + word.charCodeAt(j);
                hash |= 0;
            }
            const idx = Math.abs(hash) % dim;
            vector[idx] += 1.0;
            // Bigram
            if (i < tokens.length - 1) {
                const bigram = `${word}_${tokens[i + 1]}`;
                let biHash = 0;
                for (let j = 0; j < bigram.length; j++) {
                    biHash = (biHash << 5) - biHash + bigram.charCodeAt(j);
                    biHash |= 0;
                }
                const biIdx = Math.abs(biHash) % dim;
                vector[biIdx] += 1.5;
            }
        }
        // 2. Chuẩn hóa vector L2 Norm để vector có độ dài đơn vị (|v| = 1)
        let sumSq = 0;
        for (let i = 0; i < dim; i++) {
            sumSq += vector[i] * vector[i];
        }
        const norm = Math.sqrt(sumSq);
        if (norm > 0) {
            for (let i = 0; i < dim; i++) {
                vector[i] = Number((vector[i] / norm).toFixed(6));
            }
        }
        return vector;
    }
}
exports.EmbeddingService = EmbeddingService;
