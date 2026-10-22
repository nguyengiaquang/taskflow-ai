import prisma from '../config/prisma';
import { Prisma } from '@prisma/client';
import { ApiError } from '../utils/apiError';

export class GroupService {
  static async getAllGroups(userId?: number) {
    const where: Prisma.GroupWhereInput = userId !== undefined ? { user_id: userId } : { user_id: null };

    return prisma.group.findMany({
      where,
      orderBy: { created_at: 'desc' },
      include: {
        tags: {
          select: {
            id: true,
            name: true,
            color: true,
            _count: {
              select: {
                tasks: userId !== undefined ? { where: { user_id: userId } } : true,
              },
            },
          },
        },
        _count: {
          select: { tags: true },
        },
      },
    });
  }

  static async getGroupById(id: number, userId?: number) {
    const group = await prisma.group.findFirst({
      where: {
        id,
        ...(userId !== undefined ? { user_id: userId } : {}),
      },
      include: {
        tags: {
          include: {
            _count: {
              select: {
                tasks: userId !== undefined ? { where: { user_id: userId } } : true,
              },
            },
          },
        },
      },
    });

    if (!group) {
      throw ApiError.notFound(`Không tìm thấy nhóm với ID = ${id}`);
    }

    return group;
  }

  static async createGroup(data: { name: string; color: string }, userId?: number) {
    return prisma.group.create({
      data: {
        name: data.name.trim(),
        color: data.color.trim(),
        user_id: userId || null,
      },
    });
  }

  static async updateGroup(id: number, data: { name?: string; color?: string }, userId?: number) {
    await this.getGroupById(id, userId);

    return prisma.group.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name.trim() }),
        ...(data.color !== undefined && { color: data.color.trim() }),
      },
    });
  }

  static async deleteGroup(id: number, userId?: number) {
    await this.getGroupById(id, userId);

    return prisma.group.delete({
      where: { id },
    });
  }
}
