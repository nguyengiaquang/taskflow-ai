"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NoteController = void 0;
const note_service_1 = require("../services/note.service");
const apiResponse_1 = require("../utils/apiResponse");
const paramParser_1 = require("../utils/paramParser");
class NoteController {
    static async getNotesByTaskId(req, res, next) {
        try {
            const taskId = (0, paramParser_1.parseId)(req.params.taskId);
            const note = await note_service_1.NoteService.getTaskNote(taskId);
            return apiResponse_1.ApiResponse.success(res, note, 'Lấy ghi chú của công việc thành công');
        }
        catch (error) {
            return next(error);
        }
    }
    static async getNoteById(req, res, next) {
        try {
            const id = (0, paramParser_1.parseId)(req.params.id);
            const note = await note_service_1.NoteService.getNoteById(id);
            return apiResponse_1.ApiResponse.success(res, note, 'Lấy chi tiết ghi chú thành công');
        }
        catch (error) {
            return next(error);
        }
    }
    static async createNote(req, res, next) {
        try {
            const { task_id, content_text, content_json } = req.body;
            const newNote = await note_service_1.NoteService.upsertTaskNote(task_id, { content_text, content_json });
            return apiResponse_1.ApiResponse.created(res, newNote, 'Lưu ghi chú thành công');
        }
        catch (error) {
            return next(error);
        }
    }
    static async updateNote(req, res, next) {
        try {
            const id = (0, paramParser_1.parseId)(req.params.id);
            const updatedNote = await note_service_1.NoteService.updateNoteById(id, req.body);
            return apiResponse_1.ApiResponse.success(res, updatedNote, 'Cập nhật ghi chú thành công');
        }
        catch (error) {
            return next(error);
        }
    }
    static async deleteNote(req, res, next) {
        try {
            const id = (0, paramParser_1.parseId)(req.params.id);
            await note_service_1.NoteService.deleteNote(id);
            return apiResponse_1.ApiResponse.success(res, null, 'Xóa ghi chú thành công');
        }
        catch (error) {
            return next(error);
        }
    }
}
exports.NoteController = NoteController;
