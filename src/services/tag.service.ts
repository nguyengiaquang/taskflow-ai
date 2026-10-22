import prisma from '../config/prisma';
import { ApiError } from '../utils/apiError';

export class TagService {
  static async getAllTags(groupId?: number) {
    return prisma.tag.findMany({
      where: groupId ? { group_id: groupId } : undefined,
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
          select: { tasks: true },
        },
      },
    });
  }

  static async getTagById(id: number) {
    const tag = await prisma.tag.findUnique({
      where: { id },
      include: {
        group: true,
        _count: {
          select: { tasks: true },
        },
      },
    });

    if (!tag) {
      throw ApiError.notFound(`Không tìm thấy nhãn với ID = ${id}`);
    }

    return tag;
  }

  static async createTag(data: { name: string; color: string; group_id: number }) {
    // Kiểm tra Group có tồn tại không
    const group = await prisma.group.findUnique({
      where: { id: data.group_id },
    });

    if (!group) {
      throw ApiError.badRequest(`Nhóm (Group) với ID = ${data.group_id} không tồn tại`);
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
    data: { name?: string; color?: string; group_id?: number }
  ) {
    await this.getTagById(id);

    if (data.group_id) {
      const group = await prisma.group.findUnique({
        where: { id: data.group_id },
      });
      if (!group) {
        throw ApiError.badRequest(`Nhóm (Group) với ID = ${data.group_id} không tồn tại`);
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

  static async deleteTag(id: number) {
    await this.getTagById(id);

    return prisma.tag.delete({
      where: { id },
    });
  }
}
