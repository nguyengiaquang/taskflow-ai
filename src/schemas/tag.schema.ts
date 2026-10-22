import { z } from 'zod';

export const createTagSchema = z.object({
  body: z.object({
    name: z.string({ required_error: 'Tên nhãn là bắt buộc' }).min(1, 'Tên nhãn không được để trống').max(100, 'Tên nhãn tối đa 100 ký tự'),
    color: z.string({ required_error: 'Mã màu là bắt buộc' }).min(1, 'Mã màu không được để trống').max(30, 'Mã màu tối đa 30 ký tự'),
    group_id: z.number({ required_error: 'group_id là bắt buộc' }).int('group_id phải là số nguyên').positive('group_id phải lớn hơn 0'),
  }),
});

export const updateTagSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, 'ID phải là số nguyên dương'),
  }),
  body: z.object({
    name: z.string().min(1, 'Tên nhãn không được để trống').max(100, 'Tên nhãn tối đa 100 ký tự').optional(),
    color: z.string().min(1, 'Mã màu không được để trống').max(30, 'Mã màu tối đa 30 ký tự').optional(),
    group_id: z.number().int().positive().optional(),
  }),
});

export const getTagByIdSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, 'ID phải là số nguyên dương'),
  }),
});

export const getTagsQuerySchema = z.object({
  query: z.object({
    group_id: z.string().regex(/^\d+$/, 'group_id phải là số').optional(),
  }),
});
