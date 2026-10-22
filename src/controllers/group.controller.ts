import { Request, Response, NextFunction } from 'express';
import { GroupService } from '../services/group.service';
import { ApiResponse } from '../utils/apiResponse';
import { parseId } from '../utils/paramParser';

export class GroupController {
  static async getAllGroups(_req: Request, res: Response, next: NextFunction) {
    try {
      const groups = await GroupService.getAllGroups();
      return ApiResponse.success(res, groups, 'Lấy danh sách nhóm thành công');
    } catch (error) {
      return next(error);
    }
  }

  static async getGroupById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseId(req.params.id);
      const group = await GroupService.getGroupById(id);
      return ApiResponse.success(res, group, 'Lấy thông tin nhóm thành công');
    } catch (error) {
      return next(error);
    }
  }

  static async createGroup(req: Request, res: Response, next: NextFunction) {
    try {
      const newGroup = await GroupService.createGroup(req.body);
      return ApiResponse.created(res, newGroup, 'Tạo nhóm mới thành công');
    } catch (error) {
      return next(error);
    }
  }

  static async updateGroup(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseId(req.params.id);
      const updatedGroup = await GroupService.updateGroup(id, req.body);
      return ApiResponse.success(res, updatedGroup, 'Cập nhật nhóm thành công');
    } catch (error) {
      return next(error);
    }
  }

  static async deleteGroup(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseId(req.params.id);
      await GroupService.deleteGroup(id);
      return ApiResponse.success(res, null, 'Xóa nhóm thành công');
    } catch (error) {
      return next(error);
    }
  }
}
