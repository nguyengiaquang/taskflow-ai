import prisma from '../config/prisma';
import { ApiError } from '../utils/apiError';

export class GroupService {
  static async getAllGroups() {
    return prisma.group.findMany({
      orderBy: { created_at: 'desc' },
      include: {
        tags: {
          select: {
            id: true,
            name: true,
            color: true,
            _count: {
              select: { tasks: true },
            },
          },
        },
        _count: {
          select: { tags: true },
        },
      },
    });
  }

  static async getGroupById(id: number) {
    const group = await prisma.group.findUnique({
      where: { id },
      include: {
        tags: {
          include: {
            _count: {
              select: { tasks: true },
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

  static async createGroup(data: { name: string; color: string }) {
    return prisma.group.create({
      data: {
        name: data.name.trim(),
        color: data.color.trim(),
      },
    });
  }

  static async updateGroup(id: number, data: { name?: string; color?: string }) {
    await this.getGroupById(id);

    return prisma.group.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name.trim() }),
        ...(data.color !== undefined && { color: data.color.trim() }),
      },
    });
  }

  static async deleteGroup(id: number) {
    await this.getGroupById(id);

    return prisma.group.delete({
      where: { id },
    });
  }
}
