import { Request, Response, NextFunction } from 'express';
import { UserSettingsService } from '../services/userSettings.service';
import { ApiResponse } from '../utils/apiResponse';

export class UserSettingsController {
  static async getSettings(_req: Request, res: Response, next: NextFunction) {
    try {
      const settings = await UserSettingsService.getSettings();
      return ApiResponse.success(res, settings, 'Lấy cấu hình người dùng thành công');
    } catch (error) {
      return next(error);
    }
  }

  static async updateSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const updated = await UserSettingsService.updateSettings(req.body);
      return ApiResponse.success(res, updated, 'Cập nhật cấu hình người dùng thành công');
    } catch (error) {
      return next(error);
    }
  }
}
