"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TaskService = void 0;
const prisma_1 = __importDefault(require("../config/prisma"));
const apiError_1 = require("../utils/apiError");
class TaskService {
    static async getTasks(filter = {}) {
        const where = {};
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
        return prisma_1.default.task.findMany({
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
    static async getTaskById(id) {
        const task = await prisma_1.default.task.findUnique({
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
            throw apiError_1.ApiError.notFound(`Không tìm thấy công việc với ID = ${id}`);
        }
        return task;
    }
    static async createTask(data) {
        // Nếu có truyền tag_id, kiểm tra xem tag có tồn tại không
        if (data.tag_id) {
            const tag = await prisma_1.default.tag.findUnique({ where: { id: data.tag_id } });
            if (!tag) {
                throw apiError_1.ApiError.badRequest(`Nhãn (Tag) với ID = ${data.tag_id} không tồn tại`);
            }
        }
        return prisma_1.default.task.create({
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
    static async updateTask(id, data) {
        await this.getTaskById(id);
        if (data.tag_id) {
            const tag = await prisma_1.default.tag.findUnique({ where: { id: data.tag_id } });
            if (!tag) {
                throw apiError_1.ApiError.badRequest(`Nhãn (Tag) với ID = ${data.tag_id} không tồn tại`);
            }
        }
        return prisma_1.default.task.update({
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
    static async deleteTask(id) {
        await this.getTaskById(id);
        return prisma_1.default.task.delete({
            where: { id },
        });
    }
}
exports.TaskService = TaskService;
