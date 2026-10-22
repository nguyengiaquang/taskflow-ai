import { Request, Response, NextFunction } from 'express';
import { TimeLogService } from '../services/timeLog.service';
import { ApiResponse } from '../utils/apiResponse';
import { parseId } from '../utils/paramParser';

export class TimeLogController {
  static async getTimeLogsByTaskId(req: Request, res: Response, next: NextFunction) {
    try {
      const taskId = parseId(req.params.taskId);
      const logs = await TimeLogService.getTimeLogsByTaskId(taskId, req.user?.id);
      return ApiResponse.success(res, logs, 'Lấy danh sách nhật ký thời gian thành công');
    } catch (error) {
      return next(error);
    }
  }

  static async getTimeLogById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseId(req.params.id);
      const log = await TimeLogService.getTimeLogById(id);
      return ApiResponse.success(res, log, 'Lấy thông tin nhật ký thời gian thành công');
    } catch (error) {
      return next(error);
    }
  }

  static async createTimeLog(req: Request, res: Response, next: NextFunction) {
    try {
      const newLog = await TimeLogService.createTimeLog(req.body);
      return ApiResponse.created(res, newLog, 'Ghi nhận thời gian làm việc thành công');
    } catch (error) {
      return next(error);
    }
  }

  static async updateTimeLog(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseId(req.params.id);
      const updatedLog = await TimeLogService.updateTimeLog(id, req.body);
      return ApiResponse.success(res, updatedLog, 'Cập nhật nhật ký thời gian thành công');
    } catch (error) {
      return next(error);
    }
  }

  static async deleteTimeLog(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseId(req.params.id);
      await TimeLogService.deleteTimeLog(id, req.user?.id);
      return ApiResponse.success(res, null, 'Xóa nhật ký thời gian thành công');
    } catch (error) {
      return next(error);
    }
  }
}
