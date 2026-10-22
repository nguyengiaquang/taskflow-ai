import { z } from 'zod';

export const createNoteSchema = z.object({
  body: z.object({
    task_id: z.number({ required_error: 'task_id là bắt buộc' }).int().positive(),
    content_json: z.any().optional(),
    content_text: z.string().optional(),
  }),
});

export const updateNoteSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, 'ID phải là số nguyên dương'),
  }),
  body: z.object({
    content_json: z.any().optional(),
    content_text: z.string().optional(),
  }),
});

export const getNoteByIdSchema = z.object({
  params: z.object({
    id: z.string().regex(/^\d+$/, 'ID phải là số nguyên dương'),
  }),
});
