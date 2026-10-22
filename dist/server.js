"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = __importDefault(require("./app"));
const prisma_1 = __importDefault(require("./config/prisma"));
const PORT = process.env.PORT || 5000;
const server = app_1.default.listen(PORT, () => {
    console.log(`===============================================`);
    console.log(`🚀 Task Management Server đang chạy!`);
    console.log(`📡 URL API: http://localhost:${PORT}/api`);
    console.log(`🩺 Health check: http://localhost:${PORT}/health`);
    console.log(`🌍 Môi trường: ${process.env.NODE_ENV || 'development'}`);
    console.log(`===============================================`);
});
// Xử lý dừng server và ngắt kết nối Prisma an toàn (Graceful Shutdown)
const handleGracefulShutdown = async (signal) => {
    console.log(`\n🛑 Nhận tín hiệu ${signal}. Đang đóng server và ngắt kết nối database...`);
    server.close(async () => {
        try {
            await prisma_1.default.$disconnect();
            console.log('✅ Đã ngắt kết nối PostgreSQL an toàn.');
            process.exit(0);
        }
        catch (err) {
            console.error('❌ Lỗi khi đóng kết nối Prisma:', err);
            process.exit(1);
        }
    });
};
process.on('SIGINT', () => handleGracefulShutdown('SIGINT'));
process.on('SIGTERM', () => handleGracefulShutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
    console.error('💥 Unhandled Rejection:', reason);
});
process.on('uncaughtException', (err) => {
    console.error('💥 Uncaught Exception:', err);
    process.exit(1);
});
