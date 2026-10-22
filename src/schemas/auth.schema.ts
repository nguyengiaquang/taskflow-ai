import { z } from 'zod';

export const registerSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Tên người dùng phải có ít nhất 2 ký tự').max(50, 'Tên người dùng không vượt quá 50 ký tự'),
    email: z.string().trim().email('Địa chỉ email không hợp lệ').toLowerCase(),
    password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự').max(100, 'Mật khẩu không vượt quá 100 ký tự'),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().trim().email('Địa chỉ email không hợp lệ').toLowerCase(),
    password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
  }),
});

export const updateProfileSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Tên người dùng phải có ít nhất 2 ký tự').max(50).optional(),
    avatar: z.string().url('URL ảnh đại diện không hợp lệ').or(z.string().length(0)).optional().nullable(),
  }),
});

export type RegisterInput = z.infer<typeof registerSchema>['body'];
export type LoginInput = z.infer<typeof loginSchema>['body'];
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>['body'];
