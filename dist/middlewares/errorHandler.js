"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = void 0;
const client_1 = require("@prisma/client");
const apiError_1 = require("../utils/apiError");
const errorHandler = (err, _req, res, _next) => {
    let statusCode = err.statusCode || 500;
    let message = err.message || 'Lỗi hệ thống nội bộ';
    let errors = err.errors || undefined;
    // Xử lý lỗi do Prisma Client sinh ra
    if (err instanceof client_1.Prisma.PrismaClientKnownRequestError) {
        switch (err.code) {
            case 'P2002': {
                statusCode = 409;
                const target = err.meta?.target || [];
                message = `Dữ liệu bị trùng lặp ở trường: ${target.join(', ')}`;
                break;
            }
            case 'P2025': {
                statusCode = 404;
                message = 'Bản ghi không tồn tại hoặc đã bị xóa';
                break;
            }
            case 'P2003': {
                statusCode = 400;
                message = 'Ràng buộc khóa ngoại không hợp lệ (ID tham chiếu không tồn tại)';
                break;
            }
            default: {
                statusCode = 400;
                message = `Lỗi cơ sở dữ liệu (Prisma Code: ${err.code})`;
                break;
            }
        }
    }
    else if (err instanceof client_1.Prisma.PrismaClientValidationError) {
        statusCode = 400;
        message = 'Dữ liệu truyền vào cơ sở dữ liệu không hợp lệ';
    }
    else if (err instanceof SyntaxError && 'body' in err) {
        statusCode = 400;
        message = 'Định dạng JSON gửi lên không đúng chuẩn';
    }
    else if (!(err instanceof apiError_1.ApiError) && statusCode === 500) {
        console.error('🔥 [Unhandled Error]:', err);
    }
    const response = {
        success: false,
        message,
    };
    if (errors) {
        response.errors = errors;
    }
    if (process.env.NODE_ENV === 'development' && err.stack) {
        response.stack = err.stack;
    }
    return res.status(statusCode).json(response);
};
exports.errorHandler = errorHandler;
