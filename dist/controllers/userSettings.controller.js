"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserSettingsController = void 0;
const userSettings_service_1 = require("../services/userSettings.service");
const apiResponse_1 = require("../utils/apiResponse");
class UserSettingsController {
    static async getSettings(_req, res, next) {
        try {
            const settings = await userSettings_service_1.UserSettingsService.getSettings();
            return apiResponse_1.ApiResponse.success(res, settings, 'Lấy cấu hình người dùng thành công');
        }
        catch (error) {
            return next(error);
        }
    }
    static async updateSettings(req, res, next) {
        try {
            const updated = await userSettings_service_1.UserSettingsService.updateSettings(req.body);
            return apiResponse_1.ApiResponse.success(res, updated, 'Cập nhật cấu hình người dùng thành công');
        }
        catch (error) {
            return next(error);
        }
    }
}
exports.UserSettingsController = UserSettingsController;
