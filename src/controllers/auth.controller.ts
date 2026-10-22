import { Request, Response, NextFunction, CookieOptions } from 'express';
import { AuthService } from '../services/auth.service';
import { ApiResponse } from '../utils/apiResponse';
import { ApiError } from '../utils/apiError';

const TOKEN_COOKIE_NAME = 'token';

const getCookieOptions = (): CookieOptions => ({
  httpOnly: true, // Bảo mật chống XSS
  secure: process.env.NODE_ENV === 'production', // Chỉ HTTPS trên production
  sameSite: 'lax', // Cho phép gửi cookie khi điều hướng thông thường
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 ngày
});

export class AuthController {
  /**
   * Đăng ký tài khoản
   */
  static async register(req: Request, res: Response, next: NextFunction) {
    try {
      const { user, token } = await AuthService.register(req.body);

      // Ghi JWT vào HTTP-only cookie
      res.cookie(TOKEN_COOKIE_NAME, token, getCookieOptions());

      return ApiResponse.created(res, { user, token }, 'Đăng ký tài khoản thành công');
    } catch (error) {
      return next(error);
    }
  }

  /**
   * Đăng nhập tài khoản
   */
  static async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { user, token } = await AuthService.login(req.body);

      // Ghi JWT vào HTTP-only cookie
      res.cookie(TOKEN_COOKIE_NAME, token, getCookieOptions());

      return ApiResponse.success(res, { user, token }, 'Đăng nhập thành công');
    } catch (error) {
      return next(error);
    }
  }

  /**
   * Đăng xuất tài khoản
   */
  static async logout(_req: Request, res: Response, next: NextFunction) {
    try {
      // Xoá cookie token
      res.clearCookie(TOKEN_COOKIE_NAME, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
      });

      return ApiResponse.success(res, null, 'Đăng xuất thành công');
    } catch (error) {
      return next(error);
    }
  }

  /**
   * Lấy thông tin tài khoản hiện tại (từ cookie hoặc token đã xác thực)
   */
  static async getMe(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw ApiError.unauthorized('Bạn chưa đăng nhập');
      }

      return ApiResponse.success(res, req.user, 'Lấy thông tin người dùng thành công');
    } catch (error) {
      return next(error);
    }
  }

  /**
   * Cập nhật thông tin tài khoản cá nhân
   */
  static async updateProfile(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw ApiError.unauthorized('Bạn chưa đăng nhập');
      }

      const updatedUser = await AuthService.updateProfile(req.user.id, req.body);
      return ApiResponse.success(res, updatedUser, 'Cập nhật thông tin thành công');
    } catch (error) {
      return next(error);
    }
  }
}
