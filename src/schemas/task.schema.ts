import { z } from 'zod';

export const taskStatusEnum = z.enum(['todo', 'in_progress', 'done']);

export const createTaskSchema = z.object({
  body: z.object({
    title: z.string({ required_error: 'Tiêu đề công việc là bắt buộc' }).min(1, 'Tiêu đề không được để trống').max(255, 'Tiêu đề tối đa 255 ký tự'),
    status: taskStatusEnum.optional().default('todo'),
    tag_id: z.number().int().positive().nullable().optional(),
    total_time_spent: z.number().int().nonnegative().optional().default(0),
  }),
});

export const updateTaskSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, 'ID phải là số nguyên dương'),
  }),
  body: z.object({
    title: z.string().min(1, 'Tiêu đề không được để trống').max(255, 'Tiêu đề tối đa 255 ký tự').optional(),
    status: taskStatusEnum.optional(),
    tag_id: z.number().int().positive().nullable().optional(),
    total_time_spent: z.number().int().nonnegative().optional(),
  }),
});

export const getTaskByIdSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, 'ID phải là số nguyên dương'),
  }),
});

export const getTasksQuerySchema = z.object({
  query: z.object({
    status: taskStatusEnum.optional(),
    tag_id: z.string().regex(/^\d+$/, 'tag_id phải là số').optional(),
    group_id: z.string().regex(/^\d+$/, 'group_id phải là số').optional(),
    search: z.string().optional(),
  }),
});

export const updateTaskNoteSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, 'ID phải là số nguyên dương'),
  }),
  body: z.object({
    content_text: z.string().nullable().optional(),
    content_json: z.any().optional(),
  }),
});
