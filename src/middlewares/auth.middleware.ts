import { Request, Response, NextFunction } from 'express';
import { AuthService, AuthUserPayload } from '../services/auth.service';
import { ApiError } from '../utils/apiError';

export interface AuthenticatedUser {
  id: number;
  email: string;
  name: string;
  avatar: string | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

/**
 * Lấy JWT token từ cookie hoặc header Authorization
 */
export const extractToken = (req: Request): string | null => {
  // 1. Ưu tiên lấy từ cookie HTTP-Only 'token'
  if (req.cookies && req.cookies.token) {
    return req.cookies.token;
  }

  // 2. Dự phòng lấy từ Bearer token ở header Authorization
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7).trim();
  }

  return null;
};

/**
 * Middleware bắt buộc phải đăng nhập
 */
export const requireAuth = async (req: Request, _res: Response, next: NextFunction) => {
  try {
    const token = extractToken(req);

    if (!token) {
      return next(ApiError.unauthorized('Vui lòng đăng nhập để thực hiện hành động này'));
    }

    const payload = AuthService.verifyToken(token);
    const user = await AuthService.getUserById(payload.id);

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
};

/**
 * Middleware xác thực tùy chọn (nếu có token thì gán req.user, nếu không thì tiếp tục như khách)
 */
export const optionalAuth = async (req: Request, _res: Response, next: NextFunction) => {
  try {
    const token = extractToken(req);
    if (!token) {
      return next();
    }

    const payload = AuthService.verifyToken(token);
    const user = await AuthService.getUserById(payload.id);
    req.user = user;
    return next();
  } catch {
    // Token lỗi hoặc hết hạn thì bỏ qua để coi như khách
    return next();
  }
};
