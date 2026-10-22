"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.indexTaskParamSchema = exports.searchRagSchema = void 0;
const zod_1 = require("zod");
exports.searchRagSchema = zod_1.z.object({
    body: zod_1.z.object({
        query: zod_1.z
            .string({ required_error: 'Câu hỏi truy vấn (query) là bắt buộc' })
            .min(1, 'Câu hỏi không được để trống')
            .max(1000, 'Câu hỏi tối đa 1000 ký tự'),
        scope_filter: zod_1.z
            .object({
            scope: zod_1.z.enum(['all', 'group', 'tag', 'task']).optional().default('all'),
            group_id: zod_1.z.number().int().positive().optional(),
            tag_id: zod_1.z.number().int().positive().optional(),
            task_id: zod_1.z.number().int().positive().optional(),
        })
            .optional()
            .default({ scope: 'all' }),
        top_k: zod_1.z.number().int().min(1).max(20).optional().default(5),
    }),
});
exports.indexTaskParamSchema = zod_1.z.object({
    params: zod_1.z.object({
        taskId: zod_1.z.string().regex(/^\d+$/, 'taskId phải là số nguyên dương'),
    }),
});
