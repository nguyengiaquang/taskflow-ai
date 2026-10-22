"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getGroupByIdSchema = exports.updateGroupSchema = exports.createGroupSchema = void 0;
const zod_1 = require("zod");
exports.createGroupSchema = zod_1.z.object({
    body: zod_1.z.object({
        name: zod_1.z.string({ required_error: 'Tên nhóm là bắt buộc' }).min(1, 'Tên nhóm không được để trống').max(100, 'Tên nhóm tối đa 100 ký tự'),
        color: zod_1.z.string({ required_error: 'Mã màu là bắt buộc' }).min(1, 'Mã màu không được để trống').max(30, 'Mã màu tối đa 30 ký tự'),
    }),
});
exports.updateGroupSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().regex(/^\d+$/, 'ID phải là số nguyên dương'),
    }),
    body: zod_1.z.object({
        name: zod_1.z.string().min(1, 'Tên nhóm không được để trống').max(100, 'Tên nhóm tối đa 100 ký tự').optional(),
        color: zod_1.z.string().min(1, 'Mã màu không được để trống').max(30, 'Mã màu tối đa 30 ký tự').optional(),
    }),
});
exports.getGroupByIdSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().regex(/^\d+$/, 'ID phải là số nguyên dương'),
    }),
});
