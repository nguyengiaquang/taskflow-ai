import { z } from 'zod';

export const updateUserSettingsSchema = z.object({
  body: z.object({
    gemini_api_key: z.string().optional().nullable(),
    system_instruction: z.string().optional().nullable(),
  }),
});
