import { Request, Response, NextFunction } from 'express';
import { NoteService } from '../services/note.service';
import { ApiResponse } from '../utils/apiResponse';
import { parseId } from '../utils/paramParser';

export class NoteController {
  static async getNotesByTaskId(req: Request, res: Response, next: NextFunction) {
    try {
      const taskId = parseId(req.params.taskId);
      const note = await NoteService.getTaskNote(taskId, req.user?.id);
      return ApiResponse.success(res, note, 'Lấy ghi chú của công việc thành công');
    } catch (error) {
      return next(error);
    }
  }

  static async getNoteById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseId(req.params.id);
      const note = await NoteService.getNoteById(id, req.user?.id);
      return ApiResponse.success(res, note, 'Lấy chi tiết ghi chú thành công');
    } catch (error) {
      return next(error);
    }
  }

  static async createNote(req: Request, res: Response, next: NextFunction) {
    try {
      const { task_id, content_text, content_json } = req.body;
      const newNote = await NoteService.upsertTaskNote(task_id, { content_text, content_json }, req.user?.id);
      return ApiResponse.created(res, newNote, 'Lưu ghi chú thành công');
    } catch (error) {
      return next(error);
    }
  }

  static async updateNote(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseId(req.params.id);
      const updatedNote = await NoteService.updateNoteById(id, req.body, req.user?.id);
      return ApiResponse.success(res, updatedNote, 'Cập nhật ghi chú thành công');
    } catch (error) {
      return next(error);
    }
  }

  static async deleteNote(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseId(req.params.id);
      await NoteService.deleteNote(id, req.user?.id);
      return ApiResponse.success(res, null, 'Xóa ghi chú thành công');
    } catch (error) {
      return next(error);
    }
  }
}
