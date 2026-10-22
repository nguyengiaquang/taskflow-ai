import { TaskStatus, Prisma } from '@prisma/client';
import prisma from '../config/prisma';
import { ApiError } from '../utils/apiError';

export interface GetTasksFilter {
  status?: TaskStatus;
  tag_id?: number;
  group_id?: number;
  search?: string;
}

export class TaskService {
  static async getTasks(filter: GetTasksFilter = {}) {
    const where: Prisma.TaskWhereInput = {};

    if (filter.status) {
      where.status = filter.status;
    }

    if (filter.tag_id) {
      where.tag_id = filter.tag_id;
    }

    if (filter.group_id) {
      where.tag = {
        group_id: filter.group_id,
      };
    }

    if (filter.search) {
      where.title = {
        contains: filter.search,
        mode: 'insensitive', // Tìm kiếm không phân biệt hoa thường
      };
    }

    return prisma.task.findMany({
      where,
      orderBy: { created_at: 'desc' },
      include: {
        tag: {
          include: {
            group: true,
          },
        },
        note: {
          select: {
            id: true,
            is_indexed: true,
            updated_at: true,
          },
        },
        _count: {
          select: {
            time_logs: true,
          },
        },
      },
    });
  }

  static async getTaskById(id: number) {
    const task = await prisma.task.findUnique({
      where: { id },
      include: {
        tag: {
          include: {
            group: true,
          },
        },
        note: true,
        time_logs: {
          orderBy: { start_time: 'desc' },
        },
      },
    });

    if (!task) {
      throw ApiError.notFound(`Không tìm thấy công việc với ID = ${id}`);
    }

    return task;
  }

  static async createTask(data: {
    title: string;
    status?: TaskStatus;
    tag_id?: number | null;
    total_time_spent?: number;
  }) {
    // Nếu có truyền tag_id, kiểm tra xem tag có tồn tại không
    if (data.tag_id) {
      const tag = await prisma.tag.findUnique({ where: { id: data.tag_id } });
      if (!tag) {
        throw ApiError.badRequest(`Nhãn (Tag) với ID = ${data.tag_id} không tồn tại`);
      }
    }

    return prisma.task.create({
      data: {
        title: data.title.trim(),
        status: data.status || 'todo',
        tag_id: data.tag_id || null,
        total_time_spent: data.total_time_spent || 0,
      },
      include: {
        tag: {
          include: {
            group: true,
          },
        },
      },
    });
  }

  static async updateTask(
    id: number,
    data: {
      title?: string;
      status?: TaskStatus;
      tag_id?: number | null;
      total_time_spent?: number;
    }
  ) {
    await this.getTaskById(id);

    if (data.tag_id) {
      const tag = await prisma.tag.findUnique({ where: { id: data.tag_id } });
      if (!tag) {
        throw ApiError.badRequest(`Nhãn (Tag) với ID = ${data.tag_id} không tồn tại`);
      }
    }

    return prisma.task.update({
      where: { id },
      data: {
        ...(data.title !== undefined && { title: data.title.trim() }),
        ...(data.status !== undefined && { status: data.status }),
        ...(data.tag_id !== undefined && { tag_id: data.tag_id }),
        ...(data.total_time_spent !== undefined && { total_time_spent: data.total_time_spent }),
      },
      include: {
        tag: {
          include: {
            group: true,
          },
        },
      },
    });
  }

  static async deleteTask(id: number) {
    await this.getTaskById(id);

    return prisma.task.delete({
      where: { id },
    });
  }
}
