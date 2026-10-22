"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NoteService = void 0;
const prisma_1 = __importDefault(require("../config/prisma"));
const apiError_1 = require("../utils/apiError");
class NoteService {
    /**
     * Lấy nội dung ghi chú của một công việc (Task)
     */
    static async getTaskNote(taskId) {
        // 1. Kiểm tra task có tồn tại không
        const task = await prisma_1.default.task.findUnique({
            where: { id: taskId },
            select: { id: true, title: true },
        });
        if (!task) {
            throw apiError_1.ApiError.notFound(`Không tìm thấy công việc với ID = ${taskId}`);
        }
        // 2. Tìm note tương ứng
        const note = await prisma_1.default.note.findUnique({
            where: { task_id: taskId },
        });
        if (!note) {
            return {
                task_id: taskId,
                task_title: task.title,
                content_text: '',
                content_json: null,
                is_indexed: false,
                created_at: null,
                updated_at: null,
            };
        }
        return note;
    }
    /**
     * Cập nhật / Lưu nội dung ghi chú của công việc (Upsert)
     * - Hỗ trợ lưu cả dạng chuỗi văn bản thô (content_text) và dạng JSON cấu trúc Block (content_json)
     * - Tự động kích hoạt cờ is_indexed = false để thông báo cho module RAG
     */
    static async upsertTaskNote(taskId, data) {
        // 1. Kiểm tra task có tồn tại không
        const task = await prisma_1.default.task.findUnique({
            where: { id: taskId },
        });
        if (!task) {
            throw apiError_1.ApiError.notFound(`Không tìm thấy công việc với ID = ${taskId}`);
        }
        // 2. Upsert ghi chú (nếu đã có thì update, chưa có thì create)
        const note = await prisma_1.default.note.upsert({
            where: { task_id: taskId },
            update: {
                ...(data.content_text !== undefined && { content_text: data.content_text }),
                ...(data.content_json !== undefined && { content_json: data.content_json }),
                is_indexed: false, // Tự động reset cờ đồng bộ cho RAG
                updated_at: new Date(),
            },
            create: {
                task_id: taskId,
                content_text: data.content_text || null,
                content_json: data.content_json || null,
                is_indexed: false, // Mặc định là false để RAG lập chỉ mục sau
            },
        });
        return note;
    }
    static async getNoteById(id) {
        const note = await prisma_1.default.note.findUnique({
            where: { id },
            include: {
                task: true,
            },
        });
        if (!note) {
            throw apiError_1.ApiError.notFound(`Không tìm thấy ghi chú với ID = ${id}`);
        }
        return note;
    }
    static async updateNoteById(id, data) {
        await this.getNoteById(id);
        return prisma_1.default.note.update({
            where: { id },
            data: {
                ...(data.content_text !== undefined && { content_text: data.content_text }),
                ...(data.content_json !== undefined && { content_json: data.content_json }),
                is_indexed: false,
                updated_at: new Date(),
            },
        });
    }
    static async deleteNote(id) {
        await this.getNoteById(id);
        return prisma_1.default.note.delete({
            where: { id },
        });
    }
}
exports.NoteService = NoteService;
