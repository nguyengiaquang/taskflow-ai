"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserSettingsService = void 0;
const prisma_1 = __importDefault(require("../config/prisma"));
class UserSettingsService {
    static async getSettings() {
        let settings = await prisma_1.default.userSettings.findFirst();
        // Nếu chưa có record nào thì khởi tạo mặc định
        if (!settings) {
            settings = await prisma_1.default.userSettings.create({
                data: {
                    gemini_api_key: '',
                    system_instruction: 'Bạn là trợ lý AI thông minh hỗ trợ quản lý dự án.',
                },
            });
        }
        return settings;
    }
    static async updateSettings(data) {
        const existing = await this.getSettings();
        return prisma_1.default.userSettings.update({
            where: { id: existing.id },
            data: {
                ...(data.gemini_api_key !== undefined && { gemini_api_key: data.gemini_api_key }),
                ...(data.system_instruction !== undefined && { system_instruction: data.system_instruction }),
            },
        });
    }
}
exports.UserSettingsService = UserSettingsService;
