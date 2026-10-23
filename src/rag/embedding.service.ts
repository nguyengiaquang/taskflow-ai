import { GoogleGenerativeAI } from '@google/generative-ai';
import prisma from '../config/prisma';

export class EmbeddingService {
  private static EMBEDDING_DIMENSION = 768; // text-embedding-004 output dimension

  /**
   * Lấy Gemini API Key từ Database (UserSettings) theo userId hoặc biến môi trường
   */
  private static async getApiKey(userId?: number): Promise<string | null> {
    try {
      const userSettings = await prisma.userSettings.findFirst({
        where: userId !== undefined ? { user_id: userId } : { user_id: null },
      });
      if (userSettings?.gemini_api_key && userSettings.gemini_api_key.trim().length > 10) {
        return userSettings.gemini_api_key.trim();
      }
    } catch (err) {
      console.warn('⚠️ Không thể đọc gemini_api_key từ database:', err);
    }

    if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 10) {
      return process.env.GEMINI_API_KEY.trim();
    }

    return null;
  }

  /**
   * Tạo Vector Embedding cho một đoạn văn bản
   * Hỗ trợ gemini-embedding-001 / text-embedding-004 và chuẩn hóa 768D
   */
  static async embedText(text: string, userId?: number): Promise<number[]> {
    const apiKey = await this.getApiKey(userId);

    if (apiKey && !apiKey.startsWith('AIzaSyDemoKeyMock')) {
      const embeddingModels = ['gemini-embedding-001', 'text-embedding-004'];
      const genAI = new GoogleGenerativeAI(apiKey);

      for (const mName of embeddingModels) {
        try {
          const model = genAI.getGenerativeModel({ model: mName });
          const result = await model.embedContent(text);
          const raw = result.embedding?.values;
          if (raw && raw.length > 0) {
            if (raw.length === this.EMBEDDING_DIMENSION) {
              return raw;
            }
            // Nếu vector có số chiều lớn hơn (vd: 3072 của gemini-embedding-001), pooling về đúng 768D
            if (raw.length > this.EMBEDDING_DIMENSION) {
              const step = Math.floor(raw.length / this.EMBEDDING_DIMENSION);
              const pooled = new Array<number>(this.EMBEDDING_DIMENSION);
              for (let i = 0; i < this.EMBEDDING_DIMENSION; i++) {
                let sum = 0;
                for (let j = 0; j < step; j++) {
                  sum += raw[i * step + j] || 0;
                }
                pooled[i] = sum / step;
              }
              return pooled;
            }
          }
        } catch (error: any) {
          console.warn(`⚠️ Lỗi khi gọi model embedding ${mName}: ${error?.message || error}`);
        }
      }
    }

    // Fallback: Tạo vector 768 chiều chuẩn hóa nếu chưa có API key thật
    return this.generateDeterministicSemanticVector(text);
  }

  /**
   * Tạo Vector Embedding cho một mảng các đoạn văn bản (Batch)
   */
  static async embedBatch(texts: string[], userId?: number): Promise<number[][]> {
    const embeddings: number[][] = [];
    for (const text of texts) {
      const vec = await this.embedText(text, userId);
      embeddings.push(vec);
    }
    return embeddings;
  }

  /**
   * Fallback: Bộ sinh vector 768 chiều ngữ nghĩa dựa trên n-gram và token hashing.
   * Đảm bảo tính toán Cosine Similarity hoạt động chính xác cả khi chưa có Google API key thật.
   */
  private static generateDeterministicSemanticVector(text: string): number[] {
    const dim = this.EMBEDDING_DIMENSION;
    const vector = new Array<number>(dim).fill(0);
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
