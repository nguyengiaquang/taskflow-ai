"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const morgan_1 = __importDefault(require("morgan"));
const dotenv_1 = __importDefault(require("dotenv"));
const routes_1 = __importDefault(require("./routes"));
const errorHandler_1 = require("./middlewares/errorHandler");
const apiError_1 = require("./utils/apiError");
// Nạp biến môi trường từ .env
dotenv_1.default.config();
const app = (0, express_1.default)();
// Cấu hình CORS linh hoạt cho Frontend kết nối
const clientUrl = process.env.CLIENT_URL || '*';
app.use((0, cors_1.default)({
    origin: clientUrl === '*' ? '*' : [clientUrl, 'http://localhost:3000', 'http://localhost:5173'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
}));
// Logging request ở môi trường development
if (process.env.NODE_ENV !== 'test') {
    app.use((0, morgan_1.default)('dev'));
}
// Parse JSON và URL-encoded data
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ extended: true, limit: '10mb' }));
// Health check endpoint
app.get('/health', (_req, res) => {
    res.status(200).json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
    });
});
// Gắn toàn bộ REST API routes dưới tiền tố /api
app.use('/api', routes_1.default);
// Bắt lỗi 404 cho các route không tồn tại
app.use((req, _res, next) => {
    next(apiError_1.ApiError.notFound(`Tài nguyên '${req.method} ${req.originalUrl}' không tồn tại trên hệ thống`));
});
// Global Error Handler
app.use(errorHandler_1.errorHandler);
exports.default = app;
