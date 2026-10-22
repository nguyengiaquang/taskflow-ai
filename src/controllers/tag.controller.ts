import { Request, Response, NextFunction } from 'express';
import { TagService } from '../services/tag.service';
import { ApiResponse } from '../utils/apiResponse';
import { parseId } from '../utils/paramParser';

export class TagController {
  static async getAllTags(req: Request, res: Response, next: NextFunction) {
    try {
      const groupId = req.query.group_id ? parseInt(req.query.group_id as string, 10) : undefined;
      const tags = await TagService.getAllTags(groupId, req.user?.id);
      return ApiResponse.success(res, tags, 'Lấy danh sách nhãn thành công');
    } catch (error) {
      return next(error);
    }
  }

  static async getTagById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseId(req.params.id);
      const tag = await TagService.getTagById(id, req.user?.id);
      return ApiResponse.success(res, tag, 'Lấy thông tin nhãn thành công');
    } catch (error) {
      return next(error);
    }
  }

  static async createTag(req: Request, res: Response, next: NextFunction) {
    try {
      const newTag = await TagService.createTag(req.body, req.user?.id);
      return ApiResponse.created(res, newTag, 'Tạo nhãn mới thành công');
    } catch (error) {
      return next(error);
    }
  }

  static async updateTag(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseId(req.params.id);
      const updatedTag = await TagService.updateTag(id, req.body, req.user?.id);
      return ApiResponse.success(res, updatedTag, 'Cập nhật nhãn thành công');
    } catch (error) {
      return next(error);
    }
  }

  static async deleteTag(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseId(req.params.id);
      await TagService.deleteTag(id, req.user?.id);
      return ApiResponse.success(res, null, 'Xóa nhãn thành công');
    } catch (error) {
      return next(error);
    }
  }
}
