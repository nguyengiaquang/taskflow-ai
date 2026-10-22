import prisma from '../config/prisma';
import { Prisma } from '@prisma/client';
import { ApiError } from '../utils/apiError';

export class TagService {
  static async getAllTags(groupId?: number, userId?: number) {
    const where: Prisma.TagWhereInput = {};

    if (groupId) {
      where.group_id = groupId;
    }

    if (userId !== undefined) {
      where.group = { user_id: userId };
    } else {
      where.group = { user_id: null };
    }

    return prisma.tag.findMany({
      where,
      orderBy: { created_at: 'desc' },
      include: {
        group: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        _count: {
          select: {
            tasks: userId !== undefined ? { where: { user_id: userId } } : true,
          },
        },
      },
    });
  }

  static async getTagById(id: number, userId?: number) {
    const tag = await prisma.tag.findFirst({
      where: {
        id,
        ...(userId !== undefined ? { group: { user_id: userId } } : {}),
      },
      include: {
        group: true,
        _count: {
          select: {
            tasks: userId !== undefined ? { where: { user_id: userId } } : true,
          },
        },
      },
    });

    if (!tag) {
      throw ApiError.notFound(`Không tìm thấy nhãn với ID = ${id}`);
    }

    return tag;
  }

  static async createTag(
    data: { name: string; color: string; group_id: number },
    userId?: number
  ) {
    // Kiểm tra Group có tồn tại và thuộc quyền của User không
    const group = await prisma.group.findFirst({
      where: {
        id: data.group_id,
        ...(userId !== undefined ? { user_id: userId } : {}),
      },
    });

    if (!group) {
      throw ApiError.badRequest(`Nhóm (Group) với ID = ${data.group_id} không tồn tại hoặc bạn không có quyền`);
    }

    return prisma.tag.create({
      data: {
        name: data.name.trim(),
        color: data.color.trim(),
        group_id: data.group_id,
      },
      include: {
        group: true,
      },
    });
  }

  static async updateTag(
    id: number,
    data: { name?: string; color?: string; group_id?: number },
    userId?: number
  ) {
    await this.getTagById(id, userId);

    if (data.group_id) {
      const group = await prisma.group.findFirst({
        where: {
          id: data.group_id,
          ...(userId !== undefined ? { user_id: userId } : {}),
        },
      });
      if (!group) {
        throw ApiError.badRequest(`Nhóm (Group) với ID = ${data.group_id} không tồn tại hoặc bạn không có quyền`);
      }
    }

    return prisma.tag.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name.trim() }),
        ...(data.color !== undefined && { color: data.color.trim() }),
        ...(data.group_id !== undefined && { group_id: data.group_id }),
      },
      include: {
        group: true,
      },
    });
  }

  static async deleteTag(id: number, userId?: number) {
    await this.getTagById(id, userId);

    return prisma.tag.delete({
      where: { id },
    });
  }
}
