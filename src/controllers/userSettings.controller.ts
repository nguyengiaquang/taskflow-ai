import { Request, Response, NextFunction } from 'express';
import { UserSettingsService } from '../services/userSettings.service';
import { ApiResponse } from '../utils/apiResponse';

export class UserSettingsController {
  static async getSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const settings = await UserSettingsService.getSettings(req.user?.id);
      return ApiResponse.success(res, settings, 'Lấy cấu hình người dùng thành công');
    } catch (error) {
      return next(error);
    }
  }

  static async updateSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const updated = await UserSettingsService.updateSettings(req.body, req.user?.id);
      return ApiResponse.success(res, updated, 'Cập nhật cấu hình người dùng thành công');
    } catch (error) {
      return next(error);
    }
  }

  static async testApiKey(req: Request, res: Response, next: NextFunction) {
    try {
      const { gemini_api_key } = req.body || {};
      const result = await UserSettingsService.testApiKey(gemini_api_key, req.user?.id);
      return ApiResponse.success(res, result, result.message);
    } catch (error) {
      return next(error);
    }
  }
}
