"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GroupService = void 0;
const prisma_1 = __importDefault(require("../config/prisma"));
const apiError_1 = require("../utils/apiError");
class GroupService {
    static async getAllGroups() {
        return prisma_1.default.group.findMany({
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
    static async getGroupById(id) {
        const group = await prisma_1.default.group.findUnique({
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
            throw apiError_1.ApiError.notFound(`Không tìm thấy nhóm với ID = ${id}`);
        }
        return group;
    }
    static async createGroup(data) {
        return prisma_1.default.group.create({
            data: {
                name: data.name.trim(),
                color: data.color.trim(),
            },
        });
    }
    static async updateGroup(id, data) {
        await this.getGroupById(id);
        return prisma_1.default.group.update({
            where: { id },
            data: {
                ...(data.name !== undefined && { name: data.name.trim() }),
                ...(data.color !== undefined && { color: data.color.trim() }),
            },
        });
    }
    static async deleteGroup(id) {
        await this.getGroupById(id);
        return prisma_1.default.group.delete({
            where: { id },
        });
    }
}
exports.GroupService = GroupService;
