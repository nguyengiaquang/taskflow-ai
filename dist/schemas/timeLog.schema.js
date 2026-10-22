"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTimeLogByIdSchema = exports.updateTimeLogSchema = exports.createTimeLogSchema = void 0;
const zod_1 = require("zod");
exports.createTimeLogSchema = zod_1.z.object({
    body: zod_1.z.object({
        task_id: zod_1.z.number({ required_error: 'task_id là bắt buộc' }).int().positive(),
        start_time: zod_1.z.string({ required_error: 'start_time là bắt buộc' }).datetime({ message: 'start_time phải là định dạng ISO-8601 DateTime' }),
        end_time: zod_1.z.string().datetime({ message: 'end_time phải là định dạng ISO-8601 DateTime' }).optional(),
        duration: zod_1.z.number().int().nonnegative().optional().default(0),
    }),
});
exports.updateTimeLogSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().regex(/^\d+$/, 'ID phải là số nguyên dương'),
    }),
    body: zod_1.z.object({
        start_time: zod_1.z.string().datetime().optional(),
        end_time: zod_1.z.string().datetime().optional(),
        duration: zod_1.z.number().int().nonnegative().optional(),
    }),
});
exports.getTimeLogByIdSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().regex(/^\d+$/, 'ID phải là số nguyên dương'),
    }),
});
