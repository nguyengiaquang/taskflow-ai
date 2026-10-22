import prisma from '../config/prisma';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { ApiError } from '../utils/apiError';

export class UserSettingsService {
  static async getSettings(userId?: number) {
    let settings = await prisma.userSettings.findFirst({
      where: userId !== undefined ? { user_id: userId } : { user_id: null },
    });

    // Nếu chưa có record nào thì khởi tạo mặc định cho người dùng
    if (!settings) {
      settings = await prisma.userSettings.create({
        data: {
          user_id: userId || null,
          gemini_api_key: '',
          system_instruction: 'Bạn là trợ lý AI thông minh hỗ trợ quản lý dự án.',
        },
      });
    }

    return settings;
  }

  static async updateSettings(
    data: {
      gemini_api_key?: string | null;
      system_instruction?: string | null;
    },
    userId?: number
  ) {
    const existing = await this.getSettings(userId);

    return prisma.userSettings.update({
      where: { id: existing.id },
      data: {
        ...(data.gemini_api_key !== undefined && { gemini_api_key: data.gemini_api_key }),
        ...(data.system_instruction !== undefined && { system_instruction: data.system_instruction }),
      },
    });
  }

  static async testApiKey(apiKey?: string, userId?: number) {
    let keyToTest = apiKey?.trim();
    if (!keyToTest) {
      const settings = await this.getSettings(userId);
      keyToTest = settings.gemini_api_key?.trim() || '';
    }

    if (!keyToTest) {
      throw ApiError.badRequest('Vui lòng nhập Gemini API Key để kiểm tra');
    }

    try {
      const genAI = new GoogleGenerativeAI(keyToTest);
      // Kiểm tra bằng model embedding hoặc gemini-1.5-flash
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
      const result = await model.generateContent('Xin chào, vui lòng phản hồi đúng từ OK nếu nhận được.');
      const responseText = result.response.text();

      return {
        valid: true,
        message: 'Kết nối Google Gemini thành công! API Key hoạt động bình thường.',
        sample: responseText.trim(),
      };
    } catch (error: any) {
      const errorMsg = error?.message || String(error);
      return {
        valid: false,
        message: `Kiểm tra kết nối thất bại: ${errorMsg}`,
      };
    }
  }
}
