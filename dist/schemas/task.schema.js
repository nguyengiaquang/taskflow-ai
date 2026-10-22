"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateTaskNoteSchema = exports.getTasksQuerySchema = exports.getTaskByIdSchema = exports.updateTaskSchema = exports.createTaskSchema = exports.taskStatusEnum = void 0;
const zod_1 = require("zod");
exports.taskStatusEnum = zod_1.z.enum(['todo', 'in_progress', 'done']);
exports.createTaskSchema = zod_1.z.object({
    body: zod_1.z.object({
        title: zod_1.z.string({ required_error: 'Tiêu đề công việc là bắt buộc' }).min(1, 'Tiêu đề không được để trống').max(255, 'Tiêu đề tối đa 255 ký tự'),
        status: exports.taskStatusEnum.optional().default('todo'),
        tag_id: zod_1.z.number().int().positive().nullable().optional(),
        total_time_spent: zod_1.z.number().int().nonnegative().optional().default(0),
    }),
});
exports.updateTaskSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().regex(/^\d+$/, 'ID phải là số nguyên dương'),
    }),
    body: zod_1.z.object({
        title: zod_1.z.string().min(1, 'Tiêu đề không được để trống').max(255, 'Tiêu đề tối đa 255 ký tự').optional(),
        status: exports.taskStatusEnum.optional(),
        tag_id: zod_1.z.number().int().positive().nullable().optional(),
        total_time_spent: zod_1.z.number().int().nonnegative().optional(),
    }),
});
exports.getTaskByIdSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().regex(/^\d+$/, 'ID phải là số nguyên dương'),
    }),
});
exports.getTasksQuerySchema = zod_1.z.object({
    query: zod_1.z.object({
        status: exports.taskStatusEnum.optional(),
        tag_id: zod_1.z.string().regex(/^\d+$/, 'tag_id phải là số').optional(),
        group_id: zod_1.z.string().regex(/^\d+$/, 'group_id phải là số').optional(),
        search: zod_1.z.string().optional(),
    }),
});
exports.updateTaskNoteSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().regex(/^\d+$/, 'ID phải là số nguyên dương'),
    }),
    body: zod_1.z.object({
        content_text: zod_1.z.string().nullable().optional(),
        content_json: zod_1.z.any().optional(),
    }),
});
