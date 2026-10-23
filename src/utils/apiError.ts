export class ApiError extends Error {
  public statusCode: number;
  public isOperational: boolean;
  public errors?: any;

  constructor(statusCode: number, message: string, errors?: any, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.errors = errors;

    // Giữ nguyên stack trace
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message = 'Dữ liệu yêu cầu không hợp lệ', errors?: any): ApiError {
    return new ApiError(400, message, errors);
  }

  static unauthorized(message = 'Không có quyền truy cập'): ApiError {
    return new ApiError(401, message);
  }

  static forbidden(message = 'Bị cấm truy cập'): ApiError {
    return new ApiError(403, message);
  }

  static notFound(message = 'Không tìm thấy tài nguyên'): ApiError {
    return new ApiError(404, message);
  }

  static conflict(message = 'Dữ liệu đã tồn tại hoặc xảy ra xung đột'): ApiError {
    return new ApiError(409, message);
  }

  static internal(message = 'Lỗi máy chủ nội bộ'): ApiError {
    return new ApiError(500, message, undefined, false);
  }
}
