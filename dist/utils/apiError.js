"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApiError = void 0;
class ApiError extends Error {
    statusCode;
    isOperational;
    errors;
    constructor(statusCode, message, errors, isOperational = true) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = isOperational;
        this.errors = errors;
        // Giữ nguyên stack trace
        Error.captureStackTrace(this, this.constructor);
    }
    static badRequest(message = 'Dữ liệu yêu cầu không hợp lệ', errors) {
        return new ApiError(400, message, errors);
    }
    static unauthorized(message = 'Không có quyền truy cập') {
        return new ApiError(401, message);
    }
    static notFound(message = 'Không tìm thấy tài nguyên') {
        return new ApiError(404, message);
    }
    static conflict(message = 'Dữ liệu đã tồn tại hoặc xảy ra xung đột') {
        return new ApiError(409, message);
    }
    static internal(message = 'Lỗi máy chủ nội bộ') {
        return new ApiError(500, message, undefined, false);
    }
}
exports.ApiError = ApiError;
