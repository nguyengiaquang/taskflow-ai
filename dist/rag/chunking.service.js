"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChunkingService = void 0;
class ChunkingService {
    /**
     * Trích xuất toàn bộ văn bản có nghĩa từ content_text và content_json (Block editor)
     */
    static extractTextFromNote(contentText, contentJson) {
        const parts = [];
        // 1. Lấy từ văn bản thô / Markdown
        if (contentText && typeof contentText === 'string' && contentText.trim()) {
            parts.push(contentText.trim());
        }
        // 2. Lấy từ cấu trúc Block JSON (Editor.js, Tiptap, Notion blocks, v.v.)
        if (contentJson) {
            try {
                const blocks = Array.isArray(contentJson)
                    ? contentJson
                    : contentJson.blocks && Array.isArray(contentJson.blocks)
                        ? contentJson.blocks
                        : null;
                if (blocks) {
                    for (const block of blocks) {
                        if (!block)
                            continue;
                        // Xử lý khối paragraph / heading / quote
                        if (block.data?.text && typeof block.data.text === 'string') {
                            parts.push(block.data.text.trim());
                        }
                        // Xử lý khối list / checklist
                        if (Array.isArray(block.data?.items)) {
                            for (const item of block.data.items) {
                                if (typeof item === 'string') {
                                    parts.push(item.trim());
                                }
                                else if (item && typeof item.text === 'string') {
                                    parts.push(item.text.trim());
                                }
                            }
                        }
                        // Xử lý trường hợp block có trường content
                        if (typeof block.content === 'string') {
                            parts.push(block.content.trim());
                        }
                    }
                }
                else if (typeof contentJson === 'string') {
                    parts.push(contentJson.trim());
                }
            }
            catch (err) {
                console.warn('⚠️ Lỗi khi parse JSON blocks từ note:', err);
            }
        }
        return parts.join('\n\n');
    }
    /**
     * Tách nhỏ văn bản thành các đoạn ngắn (chunks ~ 300-500 từ) có overlap
     */
    static createChunks(fullText, metadataPrefix = '', options = {}) {
        const minWords = options.minWords ?? 300;
        const maxWords = options.maxWords ?? 500;
        const overlapWords = options.overlapWords ?? 40;
        const cleanedText = fullText.replace(/\r\n/g, '\n').trim();
        if (!cleanedText) {
            return [];
        }
        // Tách văn bản thành các câu hoặc đoạn văn để bảo toàn ngữ nghĩa
        const sentences = cleanedText
            .split(/(?<=[.?!;:\n])\s+/)
            .map((s) => s.trim())
            .filter(Boolean);
        // Nếu toàn bộ văn bản ngắn hơn mức minWords thì tạo luôn 1 chunk
        const totalWords = cleanedText.split(/\s+/).length;
        if (totalWords <= maxWords) {
            const singleChunk = metadataPrefix ? `${metadataPrefix}\n\n${cleanedText}` : cleanedText;
            return [singleChunk];
        }
        const chunks = [];
        let currentChunkWords = [];
        for (let i = 0; i < sentences.length; i++) {
            const sentence = sentences[i];
            const sentenceWords = sentence.split(/\s+/);
            // Nếu cộng thêm câu này mà vượt quá maxWords và chunk hiện tại đã đủ minWords
            if (currentChunkWords.length + sentenceWords.length > maxWords &&
                currentChunkWords.length >= minWords) {
                // Lưu chunk hiện tại
                const chunkContent = currentChunkWords.join(' ');
                const formattedChunk = metadataPrefix
                    ? `${metadataPrefix}\n\n${chunkContent}`
                    : chunkContent;
                chunks.push(formattedChunk);
                // Giữ lại phần overlap từ cuối chunk trước
                const overlap = currentChunkWords.slice(-overlapWords);
                currentChunkWords = [...overlap, ...sentenceWords];
            }
            else {
                currentChunkWords.push(...sentenceWords);
            }
        }
        // Lưu chunk cuối cùng nếu còn
        if (currentChunkWords.length > 0) {
            const chunkContent = currentChunkWords.join(' ');
            const formattedChunk = metadataPrefix
                ? `${metadataPrefix}\n\n${chunkContent}`
                : chunkContent;
            chunks.push(formattedChunk);
        }
        return chunks;
    }
}
exports.ChunkingService = ChunkingService;
