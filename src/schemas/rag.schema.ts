import { z } from 'zod';

export const searchRagSchema = z.object({
  body: z.object({
    query: z
      .string({ required_error: 'Câu hỏi truy vấn (query) là bắt buộc' })
      .min(1, 'Câu hỏi không được để trống')
      .max(1000, 'Câu hỏi tối đa 1000 ký tự'),
    scope_filter: z
      .object({
        scope: z.enum(['all', 'group', 'tag', 'task']).optional().default('all'),
        group_id: z.number().int().positive().optional(),
        tag_id: z.number().int().positive().optional(),
        task_id: z.number().int().positive().optional(),
      })
      .optional()
      .default({ scope: 'all' }),
    top_k: z.number().int().min(1).max(20).optional().default(5),
  }),
});

export const indexTaskParamSchema = z.object({
  params: z.object({
    taskId: z.string().regex(/^\d+$/, 'taskId phải là số nguyên dương'),
  }),
});

export const chatRagSchema = z.object({
  body: z.object({
    query: z
      .string({ required_error: 'Câu hỏi là bắt buộc' })
      .min(1, 'Câu hỏi không được để trống')
      .max(3000, 'Câu hỏi tối đa 3000 ký tự'),
    scope_filter: z
      .object({
        scope: z.enum(['all', 'group', 'tag', 'task']).optional().default('all'),
        group_id: z.number().int().positive().optional(),
        tag_id: z.number().int().positive().optional(),
        task_id: z.number().int().positive().optional(),
      })
      .optional()
      .default({ scope: 'all' }),
    history: z
      .array(
        z.object({
          role: z.string(),
          content: z.string(),
        })
      )
      .optional()
      .default([]),
  }),
});
