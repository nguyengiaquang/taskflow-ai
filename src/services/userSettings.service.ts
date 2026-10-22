import prisma from '../config/prisma';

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
}
