import { z } from 'zod';

export const createGroupSchema = z.object({
  body: z.object({
    name: z.string({ required_error: 'Tên nhóm là bắt buộc' }).min(1, 'Tên nhóm không được để trống').max(100, 'Tên nhóm tối đa 100 ký tự'),
    color: z.string({ required_error: 'Mã màu là bắt buộc' }).min(1, 'Mã màu không được để trống').max(30, 'Mã màu tối đa 30 ký tự'),
  }),
});

export const updateGroupSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, 'ID phải là số nguyên dương'),
  }),
  body: z.object({
    name: z.string().min(1, 'Tên nhóm không được để trống').max(100, 'Tên nhóm tối đa 100 ký tự').optional(),
    color: z.string().min(1, 'Mã màu không được để trống').max(30, 'Mã màu tối đa 30 ký tự').optional(),
  }),
});

export const getGroupByIdSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, 'ID phải là số nguyên dương'),
  }),
});
