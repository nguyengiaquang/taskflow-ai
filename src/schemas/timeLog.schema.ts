import { z } from 'zod';

export const createTimeLogSchema = z.object({
  body: z.object({
    task_id: z.number({ required_error: 'task_id là bắt buộc' }).int().positive(),
    start_time: z.string({ required_error: 'start_time là bắt buộc' }).datetime({ message: 'start_time phải là định dạng ISO-8601 DateTime' }),
    end_time: z.string().datetime({ message: 'end_time phải là định dạng ISO-8601 DateTime' }).optional(),
    duration: z.number().int().nonnegative().optional().default(0),
  }),
});

export const updateTimeLogSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, 'ID phải là số nguyên dương'),
  }),
  body: z.object({
    start_time: z.string().datetime().optional(),
    end_time: z.string().datetime().optional(),
    duration: z.number().int().nonnegative().optional(),
  }),
});

export const getTimeLogByIdSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, 'ID phải là số nguyên dương'),
  }),
});
