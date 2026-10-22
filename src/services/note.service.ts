import prisma from '../config/prisma';
import { ApiError } from '../utils/apiError';

export class NoteService {
  /**
   * Lấy nội dung ghi chú của một công việc (Task)
   */
  static async getTaskNote(taskId: number, userId?: number) {
    // 1. Kiểm tra task có tồn tại và thuộc quyền user không
    const task = await prisma.task.findFirst({
      where: {
        id: taskId,
        ...(userId !== undefined ? { user_id: userId } : {}),
      },
      select: { id: true, title: true },
    });

    if (!task) {
      throw ApiError.notFound(`Không tìm thấy công việc với ID = ${taskId} hoặc bạn không có quyền`);
    }

    // 2. Tìm note tương ứng
    const note = await prisma.note.findUnique({
      where: { task_id: taskId },
    });

    if (!note) {
      return {
        task_id: taskId,
        task_title: task.title,
        content_text: '',
        content_json: null,
        is_indexed: false,
        created_at: null,
        updated_at: null,
      };
    }

    return note;
  }

  /**
   * Cập nhật / Lưu nội dung ghi chú của công việc (Upsert)
   * - Hỗ trợ lưu cả dạng chuỗi văn bản thô (content_text) và dạng JSON cấu trúc Block (content_json)
   * - Tự động kích hoạt cờ is_indexed = false để thông báo cho module RAG
   */
  static async upsertTaskNote(
    taskId: number,
    data: {
      content_text?: string | null;
      content_json?: any;
    },
    userId?: number
  ) {
    // 1. Kiểm tra task có tồn tại và thuộc quyền user không
    const task = await prisma.task.findFirst({
      where: {
        id: taskId,
        ...(userId !== undefined ? { user_id: userId } : {}),
      },
    });

    if (!task) {
      throw ApiError.notFound(`Không tìm thấy công việc với ID = ${taskId} hoặc bạn không có quyền`);
    }

    // 2. Upsert ghi chú (nếu đã có thì update, chưa có thì create)
    const note = await prisma.note.upsert({
      where: { task_id: taskId },
      update: {
        ...(data.content_text !== undefined && { content_text: data.content_text }),
        ...(data.content_json !== undefined && { content_json: data.content_json }),
        is_indexed: false, // Tự động reset cờ đồng bộ cho RAG
        updated_at: new Date(),
      },
      create: {
        task_id: taskId,
        content_text: data.content_text || null,
        content_json: data.content_json || null,
        is_indexed: false, // Mặc định là false để RAG lập chỉ mục sau
      },
    });

    return note;
  }

  static async getNoteById(id: number, userId?: number) {
    const note = await prisma.note.findUnique({
      where: { id },
      include: {
        task: true,
      },
    });

    if (!note || (userId !== undefined && note.task.user_id !== userId)) {
      throw ApiError.notFound(`Không tìm thấy ghi chú với ID = ${id} hoặc bạn không có quyền`);
    }

    return note;
  }

  static async updateNoteById(
    id: number,
    data: {
      content_text?: string | null;
      content_json?: any;
    },
    userId?: number
  ) {
    await this.getNoteById(id, userId);

    return prisma.note.update({
      where: { id },
      data: {
        ...(data.content_text !== undefined && { content_text: data.content_text }),
        ...(data.content_json !== undefined && { content_json: data.content_json }),
        is_indexed: false,
        updated_at: new Date(),
      },
    });
  }

  static async deleteNote(id: number, userId?: number) {
    await this.getNoteById(id, userId);

    return prisma.note.delete({
      where: { id },
    });
  }
}
