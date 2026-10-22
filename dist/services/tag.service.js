"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TagService = void 0;
const prisma_1 = __importDefault(require("../config/prisma"));
const apiError_1 = require("../utils/apiError");
class TagService {
    static async getAllTags(groupId) {
        return prisma_1.default.tag.findMany({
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
    static async getTagById(id) {
        const tag = await prisma_1.default.tag.findUnique({
            where: { id },
            include: {
                group: true,
                _count: {
                    select: { tasks: true },
                },
            },
        });
        if (!tag) {
            throw apiError_1.ApiError.notFound(`Không tìm thấy nhãn với ID = ${id}`);
        }
        return tag;
    }
    static async createTag(data) {
        // Kiểm tra Group có tồn tại không
        const group = await prisma_1.default.group.findUnique({
            where: { id: data.group_id },
        });
        if (!group) {
            throw apiError_1.ApiError.badRequest(`Nhóm (Group) với ID = ${data.group_id} không tồn tại`);
        }
        return prisma_1.default.tag.create({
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
    static async updateTag(id, data) {
        await this.getTagById(id);
        if (data.group_id) {
            const group = await prisma_1.default.group.findUnique({
                where: { id: data.group_id },
            });
            if (!group) {
                throw apiError_1.ApiError.badRequest(`Nhóm (Group) với ID = ${data.group_id} không tồn tại`);
            }
        }
        return prisma_1.default.tag.update({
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
    static async deleteTag(id) {
        await this.getTagById(id);
        return prisma_1.default.tag.delete({
            where: { id },
        });
    }
}
exports.TagService = TagService;
