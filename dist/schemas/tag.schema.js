"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTagsQuerySchema = exports.getTagByIdSchema = exports.updateTagSchema = exports.createTagSchema = void 0;
const zod_1 = require("zod");
exports.createTagSchema = zod_1.z.object({
    body: zod_1.z.object({
        name: zod_1.z.string({ required_error: 'Tên nhãn là bắt buộc' }).min(1, 'Tên nhãn không được để trống').max(100, 'Tên nhãn tối đa 100 ký tự'),
        color: zod_1.z.string({ required_error: 'Mã màu là bắt buộc' }).min(1, 'Mã màu không được để trống').max(30, 'Mã màu tối đa 30 ký tự'),
        group_id: zod_1.z.number({ required_error: 'group_id là bắt buộc' }).int('group_id phải là số nguyên').positive('group_id phải lớn hơn 0'),
    }),
});
exports.updateTagSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().regex(/^\d+$/, 'ID phải là số nguyên dương'),
    }),
    body: zod_1.z.object({
        name: zod_1.z.string().min(1, 'Tên nhãn không được để trống').max(100, 'Tên nhãn tối đa 100 ký tự').optional(),
        color: zod_1.z.string().min(1, 'Mã màu không được để trống').max(30, 'Mã màu tối đa 30 ký tự').optional(),
        group_id: zod_1.z.number().int().positive().optional(),
    }),
});
exports.getTagByIdSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().regex(/^\d+$/, 'ID phải là số nguyên dương'),
    }),
});
exports.getTagsQuerySchema = zod_1.z.object({
    query: zod_1.z.object({
        group_id: zod_1.z.string().regex(/^\d+$/, 'group_id phải là số').optional(),
    }),
});
