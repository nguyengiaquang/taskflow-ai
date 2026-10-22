import { Request, Response, NextFunction } from 'express';
import { TaskStatus } from '@prisma/client';
import { TaskService } from '../services/task.service';
import { TimeLogService } from '../services/timeLog.service';
import { NoteService } from '../services/note.service';
import { ApiResponse } from '../utils/apiResponse';
import { parseId } from '../utils/paramParser';

export class TaskController {
  static async getTasks(req: Request, res: Response, next: NextFunction) {
    try {
      const { status, tag_id, group_id, search } = req.query;

      const tasks = await TaskService.getTasks(
        {
          status: status as TaskStatus | undefined,
          tag_id: tag_id ? parseInt(tag_id as string, 10) : undefined,
          group_id: group_id ? parseInt(group_id as string, 10) : undefined,
          search: search as string | undefined,
        },
        req.user?.id
      );

      return ApiResponse.success(res, tasks, 'Lấy danh sách công việc thành công');
    } catch (error) {
      return next(error);
    }
  }

  static async getTaskById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseId(req.params.id);
      const task = await TaskService.getTaskById(id, req.user?.id);
      return ApiResponse.success(res, task, 'Lấy thông tin công việc thành công');
    } catch (error) {
      return next(error);
    }
  }

  static async createTask(req: Request, res: Response, next: NextFunction) {
    try {
      const newTask = await TaskService.createTask(req.body, req.user?.id);
      return ApiResponse.created(res, newTask, 'Tạo công việc mới thành công');
    } catch (error) {
      return next(error);
    }
  }

  static async updateTask(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseId(req.params.id);
      const updatedTask = await TaskService.updateTask(id, req.body, req.user?.id);
      return ApiResponse.success(res, updatedTask, 'Cập nhật công việc thành công');
    } catch (error) {
      return next(error);
    }
  }

  static async deleteTask(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseId(req.params.id);
      await TaskService.deleteTask(id, req.user?.id);
      return ApiResponse.success(res, null, 'Xóa công việc thành công');
    } catch (error) {
      return next(error);
    }
  }

  // -----------------------------------------------------------------
  // 1. Time Tracking Endpoints
  // -----------------------------------------------------------------

  /**
   * POST /api/tasks/:id/start-timer
   * Bắt đầu đếm giờ cho 1 task (tự động pause các task đang chạy khác của người dùng)
   */
  static async startTimer(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseId(req.params.id);
      const result = await TimeLogService.startTimer(id, req.user?.id);
      return ApiResponse.success(res, result, result.message);
    } catch (error) {
      return next(error);
    }
  }

  /**
   * POST /api/tasks/:id/stop-timer
   * Dừng đếm giờ, tự động tính số giây thực tế trôi qua, lưu vào TimeLogs và cộng dồn vào total_time_spent
   */
  static async stopTimer(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseId(req.params.id);
      const result = await TimeLogService.stopTimer(id, req.user?.id);
      return ApiResponse.success(res, result, result.message);
    } catch (error) {
      return next(error);
    }
  }

  /**
   * GET /api/tasks/active-timer
   * Lấy ra task duy nhất đang trong trạng thái bật đếm giờ của người dùng hiện tại
   */
  static async getActiveTimer(req: Request, res: Response, next: NextFunction) {
    try {
      const activeTimer = await TimeLogService.getActiveTimer(req.user?.id);
      if (!activeTimer) {
        return ApiResponse.success(
          res,
          null,
          'Hiện không có công việc nào đang bật đếm giờ'
        );
      }
      return ApiResponse.success(
        res,
        activeTimer,
        'Lấy thông tin bộ đếm giờ đang hoạt động thành công'
      );
    } catch (error) {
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
  static async getTaskNote(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseId(req.params.id);
      const note = await NoteService.getTaskNote(id, req.user?.id);
      return ApiResponse.success(res, note, 'Lấy nội dung ghi chú thành công');
    } catch (error) {
      return next(error);
    }
  }

  /**
   * PUT /api/tasks/:id/note
   * Cập nhật nội dung ghi chú (hỗ trợ cả chuỗi văn bản thô và JSON cấu trúc Block)
   * Tự động kích hoạt cờ is_indexed = false cho RAG
   */
  static async updateTaskNote(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseId(req.params.id);
      const updatedNote = await NoteService.upsertTaskNote(id, req.body, req.user?.id);
      return ApiResponse.success(res, updatedNote, 'Cập nhật ghi chú thành công');
    } catch (error) {
      return next(error);
    }
  }
}
