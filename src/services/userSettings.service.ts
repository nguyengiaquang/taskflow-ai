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

  /**
   * Tự động phát hiện mô hình Gemini khả dụng cho API Key của người dùng
   */
  static async getAvailableGenerativeModel(apiKey: string): Promise<string> {
    const candidateFallbacks = [
      'gemini-2.5-flash',
      'gemini-2.0-flash',
      'gemini-flash-latest',
      'gemini-1.5-flash-latest',
      'gemini-1.5-flash',
      'gemini-pro',
    ];

    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
      if (res.ok) {
        const json: any = await res.json();
        const genModels: any[] = (json.models || []).filter((m: any) =>
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes('generateContent')
        );

        const preferred =
          genModels.find((m) => m.name.includes('2.5-flash')) ||
          genModels.find((m) => m.name.includes('2.0-flash')) ||
          genModels.find((m) => m.name.includes('flash-latest')) ||
          genModels.find((m) => m.name.includes('1.5-flash')) ||
          genModels.find((m) => m.name.includes('flash')) ||
          genModels.find((m) => m.name.includes('gemini-pro')) ||
          genModels[0];

        if (preferred?.name) {
          return preferred.name.replace(/^models\//, '');
        }
      }
    } catch (err) {
      console.warn('⚠️ Không thể tự động liệt kê models từ Google API:', err);
    }

    return candidateFallbacks[0];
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

    // 0. Cảnh báo nếu là khóa mẫu (Demo key)
    if (keyToTest.startsWith('AIzaSyDemo') || keyToTest.length < 30) {
      return {
        valid: false,
        message:
          'Khóa API hiện tại là khóa mẫu (Demo). Bạn vui lòng truy cập https://aistudio.google.com/app/apikey để tạo và dán khóa API thật của bạn (bắt đầu bằng AIzaSy... và có độ dài 39 ký tự).',
      };
    }

    // 1. Kiểm tra tính hợp lệ của API Key qua Endpoint Model List của Google
    let genModels: any[] = [];
    try {
      const listRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${keyToTest}`
      );
      const listJson: any = await listRes.json();

      if (!listRes.ok) {
        const errorDetail = listJson?.error?.message || `HTTP ${listRes.status}`;
        if (
          errorDetail.toLowerCase().includes('api key not valid') ||
          listRes.status === 400 ||
          listRes.status === 403
        ) {
          return {
            valid: false,
            message:
              'Khóa API không hợp lệ. Vui lòng kiểm tra lại mã API Key đã sao chép từ Google AI Studio (bắt đầu bằng AIzaSy...).',
          };
        }
        return {
          valid: false,
          message: `Kiểm tra kết nối thất bại: ${errorDetail}`,
        };
      }

      // Lấy danh sách các model Google trả về có hỗ trợ generateContent
      genModels = (listJson.models || []).filter(
        (m: any) =>
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes('generateContent')
      );
    } catch (err: any) {
      console.warn('⚠️ Lỗi kiểm tra danh sách model:', err?.message || err);
      return {
        valid: false,
        message: `Không thể kết nối đến máy chủ Google Gemini: ${err?.message || err}`,
      };
    }

    // 2. Lựa chọn mô hình khả dụng theo thứ tự ưu tiên
    const modelNamesFromGoogle = genModels.map((m: any) => m.name.replace(/^models\//, ''));
    const preferred =
      modelNamesFromGoogle.find((name: string) => name.includes('2.5-flash')) ||
      modelNamesFromGoogle.find((name: string) => name.includes('2.0-flash')) ||
      modelNamesFromGoogle.find((name: string) => name.includes('flash-latest')) ||
      modelNamesFromGoogle.find((name: string) => name.includes('1.5-flash')) ||
      modelNamesFromGoogle.find((name: string) => name.includes('flash')) ||
      modelNamesFromGoogle[0] ||
      'gemini-2.0-flash';

    const candidateModels = Array.from(
      new Set([preferred, ...modelNamesFromGoogle].filter(Boolean))
    );

    const genAI = new GoogleGenerativeAI(keyToTest);
    let lastErrorMsg = '';

    for (const modelName of candidateModels) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent('Xin chào, vui lòng phản hồi đúng từ OK nếu nhận được.');
        const responseText = result.response.text();

        return {
          valid: true,
          message: `Kết nối Google Gemini thành công! Đã kích hoạt mô hình ${modelName}.`,
          model: modelName,
          sample: responseText.trim(),
        };
      } catch (error: any) {
        lastErrorMsg = error?.message || String(error);
        console.warn(`⚠️ Mô hình ${modelName} không phản hồi: ${lastErrorMsg}`);
      }
    }

    return {
      valid: false,
      message: `Kiểm tra kết nối thất bại: ${lastErrorMsg || 'Không có mô hình Gemini nào phản hồi khả dụng cho khóa API này.'}`,
    };
  }
}
