import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../config/prisma';
import { ApiError } from '../utils/apiError';
import { RegisterInput, LoginInput, UpdateProfileInput } from '../schemas/auth.schema';

const JWT_SECRET = process.env.JWT_SECRET || 'taskflow_jwt_secret_super_key_2026';
const JWT_EXPIRES_IN = '7d';

export interface AuthUserPayload {
  id: number;
  email: string;
}

export class AuthService {
  /**
   * Helper loại bỏ trường nhạy cảm (password) khỏi thông tin người dùng
   */
  private static sanitizeUser(user: {
    id: number;
    email: string;
    name: string;
    avatar: string | null;
    created_at: Date;
    updated_at: Date;
  }) {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      avatar: user.avatar,
      created_at: user.created_at,
      updated_at: user.updated_at,
    };
  }

  /**
   * Ký JWT Token
   */
  static generateToken(payload: AuthUserPayload): string {
    return jwt.sign(payload, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
    });
  }

  /**
   * Xác thực và giải mã JWT Token
   */
  static verifyToken(token: string): AuthUserPayload {
    try {
      return jwt.verify(token, JWT_SECRET) as AuthUserPayload;
    } catch {
      throw ApiError.unauthorized('Phiên đăng nhập không hợp lệ hoặc đã hết hạn');
    }
  }

  /**
   * Đăng ký tài khoản mới
   */
  static async register(data: RegisterInput) {
    const existingUser = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (existingUser) {
      throw ApiError.conflict('Email này đã được sử dụng bởi một tài khoản khác');
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const newUser = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        password: hashedPassword,
      },
    });

    // Tự động khởi tạo không gian làm việc ban đầu cho người dùng mới
    const defaultGroup = await prisma.group.create({
      data: {
        name: 'Dự án & Công việc',
        color: '#4F46E5', // Indigo
        user_id: newUser.id,
      },
    });

    const defaultTag = await prisma.tag.create({
      data: {
        name: 'Nhiệm vụ',
        color: '#6366F1',
        group_id: defaultGroup.id,
      },
    });

    await prisma.task.create({
      data: {
        title: `Chào mừng ${newUser.name} đến với TaskFlow! Khám phá Kanban & Time Tracking`,
        status: 'in_progress',
        tag_id: defaultTag.id,
        user_id: newUser.id,
        total_time_spent: 0,
      },
    });

    const token = this.generateToken({ id: newUser.id, email: newUser.email });
    const user = this.sanitizeUser(newUser);

    return { user, token };
  }

  /**
   * Đăng nhập
   */
  static async login(data: LoginInput) {
    const user = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (!user) {
      throw ApiError.unauthorized('Email hoặc mật khẩu không chính xác');
    }

    const isMatch = await bcrypt.compare(data.password, user.password);
    if (!isMatch) {
      throw ApiError.unauthorized('Email hoặc mật khẩu không chính xác');
    }

    const token = this.generateToken({ id: user.id, email: user.email });
    const sanitizedUser = this.sanitizeUser(user);

    return { user: sanitizedUser, token };
  }

  /**
   * Lấy thông tin người dùng theo ID
   */
  static async getUserById(userId: number) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw ApiError.notFound('Người dùng không tồn tại');
    }

    return this.sanitizeUser(user);
  }

  /**
   * Cập nhật thông tin profile
   */
  static async updateProfile(userId: number, data: UpdateProfileInput) {
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(data.name ? { name: data.name } : {}),
        ...(data.avatar !== undefined ? { avatar: data.avatar } : {}),
      },
    });

    return this.sanitizeUser(user);
  }
}
