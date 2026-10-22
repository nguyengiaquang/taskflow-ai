"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getNoteByIdSchema = exports.updateNoteSchema = exports.createNoteSchema = void 0;
const zod_1 = require("zod");
exports.createNoteSchema = zod_1.z.object({
    body: zod_1.z.object({
        task_id: zod_1.z.number({ required_error: 'task_id là bắt buộc' }).int().positive(),
        content_json: zod_1.z.any().optional(),
        content_text: zod_1.z.string().optional(),
    }),
});
exports.updateNoteSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().regex(/^\d+$/, 'ID phải là số nguyên dương'),
    }),
    body: zod_1.z.object({
        content_json: zod_1.z.any().optional(),
        content_text: zod_1.z.string().optional(),
    }),
});
exports.getNoteByIdSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().regex(/^\d+$/, 'ID phải là số nguyên dương'),
    }),
});
