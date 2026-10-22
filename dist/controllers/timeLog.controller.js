"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TimeLogController = void 0;
const timeLog_service_1 = require("../services/timeLog.service");
const apiResponse_1 = require("../utils/apiResponse");
const paramParser_1 = require("../utils/paramParser");
class TimeLogController {
    static async getTimeLogsByTaskId(req, res, next) {
        try {
            const taskId = (0, paramParser_1.parseId)(req.params.taskId);
            const logs = await timeLog_service_1.TimeLogService.getTimeLogsByTaskId(taskId);
            return apiResponse_1.ApiResponse.success(res, logs, 'Lấy danh sách nhật ký thời gian thành công');
        }
        catch (error) {
            return next(error);
        }
    }
    static async getTimeLogById(req, res, next) {
        try {
            const id = (0, paramParser_1.parseId)(req.params.id);
            const log = await timeLog_service_1.TimeLogService.getTimeLogById(id);
            return apiResponse_1.ApiResponse.success(res, log, 'Lấy thông tin nhật ký thời gian thành công');
        }
        catch (error) {
            return next(error);
        }
    }
    static async createTimeLog(req, res, next) {
        try {
            const newLog = await timeLog_service_1.TimeLogService.createTimeLog(req.body);
            return apiResponse_1.ApiResponse.created(res, newLog, 'Ghi nhận thời gian làm việc thành công');
        }
        catch (error) {
            return next(error);
        }
    }
    static async updateTimeLog(req, res, next) {
        try {
            const id = (0, paramParser_1.parseId)(req.params.id);
            const updatedLog = await timeLog_service_1.TimeLogService.updateTimeLog(id, req.body);
            return apiResponse_1.ApiResponse.success(res, updatedLog, 'Cập nhật nhật ký thời gian thành công');
        }
        catch (error) {
            return next(error);
        }
    }
    static async deleteTimeLog(req, res, next) {
        try {
            const id = (0, paramParser_1.parseId)(req.params.id);
            await timeLog_service_1.TimeLogService.deleteTimeLog(id);
            return apiResponse_1.ApiResponse.success(res, null, 'Xóa nhật ký thời gian thành công');
        }
        catch (error) {
            return next(error);
        }
    }
}
exports.TimeLogController = TimeLogController;
