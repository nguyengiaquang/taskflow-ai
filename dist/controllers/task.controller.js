"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TaskController = void 0;
const task_service_1 = require("../services/task.service");
const timeLog_service_1 = require("../services/timeLog.service");
const note_service_1 = require("../services/note.service");
const apiResponse_1 = require("../utils/apiResponse");
const paramParser_1 = require("../utils/paramParser");
class TaskController {
    static async getTasks(req, res, next) {
        try {
            const { status, tag_id, group_id, search } = req.query;
            const tasks = await task_service_1.TaskService.getTasks({
                status: status,
                tag_id: tag_id ? parseInt(tag_id, 10) : undefined,
                group_id: group_id ? parseInt(group_id, 10) : undefined,
                search: search,
            });
            return apiResponse_1.ApiResponse.success(res, tasks, 'Lấy danh sách công việc thành công');
        }
        catch (error) {
            return next(error);
        }
    }
    static async getTaskById(req, res, next) {
        try {
            const id = (0, paramParser_1.parseId)(req.params.id);
            const task = await task_service_1.TaskService.getTaskById(id);
            return apiResponse_1.ApiResponse.success(res, task, 'Lấy thông tin công việc thành công');
        }
        catch (error) {
            return next(error);
        }
    }
    static async createTask(req, res, next) {
        try {
            const newTask = await task_service_1.TaskService.createTask(req.body);
            return apiResponse_1.ApiResponse.created(res, newTask, 'Tạo công việc mới thành công');
        }
        catch (error) {
            return next(error);
        }
    }
    static async updateTask(req, res, next) {
        try {
            const id = (0, paramParser_1.parseId)(req.params.id);
            const updatedTask = await task_service_1.TaskService.updateTask(id, req.body);
            return apiResponse_1.ApiResponse.success(res, updatedTask, 'Cập nhật công việc thành công');
        }
        catch (error) {
            return next(error);
        }
    }
    static async deleteTask(req, res, next) {
        try {
            const id = (0, paramParser_1.parseId)(req.params.id);
            await task_service_1.TaskService.deleteTask(id);
            return apiResponse_1.ApiResponse.success(res, null, 'Xóa công việc thành công');
        }
        catch (error) {
            return next(error);
        }
    }
    // -----------------------------------------------------------------
    // 1. Time Tracking Endpoints
    // -----------------------------------------------------------------
    /**
     * POST /api/tasks/:id/start-timer
     * Bắt đầu đếm giờ cho 1 task (tự động pause các task đang chạy khác)
     */
    static async startTimer(req, res, next) {
        try {
            const id = (0, paramParser_1.parseId)(req.params.id);
            const result = await timeLog_service_1.TimeLogService.startTimer(id);
            return apiResponse_1.ApiResponse.success(res, result, result.message);
        }
        catch (error) {
            return next(error);
        }
    }
    /**
     * POST /api/tasks/:id/stop-timer
     * Dừng đếm giờ, tự động tính số giây thực tế trôi qua, lưu vào TimeLogs và cộng dồn vào total_time_spent
     */
    static async stopTimer(req, res, next) {
        try {
            const id = (0, paramParser_1.parseId)(req.params.id);
            const result = await timeLog_service_1.TimeLogService.stopTimer(id);
            return apiResponse_1.ApiResponse.success(res, result, result.message);
        }
        catch (error) {
            return next(error);
        }
    }
    /**
     * GET /api/tasks/active-timer
     * Lấy ra task duy nhất đang trong trạng thái bật đếm giờ
     */
    static async getActiveTimer(_req, res, next) {
        try {
            const activeTimer = await timeLog_service_1.TimeLogService.getActiveTimer();
            if (!activeTimer) {
                return apiResponse_1.ApiResponse.success(res, null, 'Hiện không có công việc nào đang bật đếm giờ');
            }
            return apiResponse_1.ApiResponse.success(res, activeTimer, 'Lấy thông tin bộ đếm giờ đang hoạt động thành công');
        }
        catch (error) {
            return next(error);
        }
    }
    // -----------------------------------------------------------------
    // 2. Task Notes Endpoints
    // -----------------------------------------------------------------
    /**
     * GET /api/tasks/:id/note
     * Lấy nội dung ghi chú của công việc
     */
    static async getTaskNote(req, res, next) {
        try {
            const id = (0, paramParser_1.parseId)(req.params.id);
            const note = await note_service_1.NoteService.getTaskNote(id);
            return apiResponse_1.ApiResponse.success(res, note, 'Lấy nội dung ghi chú thành công');
        }
        catch (error) {
            return next(error);
        }
    }
    /**
     * PUT /api/tasks/:id/note
     * Cập nhật nội dung ghi chú (hỗ trợ cả chuỗi văn bản thô và JSON cấu trúc Block)
     * Tự động kích hoạt cờ is_indexed = false cho RAG
     */
    static async updateTaskNote(req, res, next) {
        try {
            const id = (0, paramParser_1.parseId)(req.params.id);
            const updatedNote = await note_service_1.NoteService.upsertTaskNote(id, req.body);
            return apiResponse_1.ApiResponse.success(res, updatedNote, 'Cập nhật ghi chú thành công');
        }
        catch (error) {
            return next(error);
        }
    }
}
exports.TaskController = TaskController;
