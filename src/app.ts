import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import apiRoutes from './routes';
import { errorHandler } from './middlewares/errorHandler';
import { ApiError } from './utils/apiError';

// Nạp biến môi trường từ .env
dotenv.config();

const app: Application = express();

// Cấu hình CORS linh hoạt cho Frontend kết nối
const clientUrl = process.env.CLIENT_URL || '*';
app.use(
  cors({
    origin: clientUrl === '*' ? '*' : [clientUrl, 'http://localhost:3000', 'http://localhost:5173'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);

// Logging request ở môi trường development
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Parse JSON và URL-encoded data
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check endpoint
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Gắn toàn bộ REST API routes dưới tiền tố /api
app.use('/api', apiRoutes);

// Bắt lỗi 404 cho các route không tồn tại
app.use((req: Request, _res: Response, next: NextFunction) => {
  next(ApiError.notFound(`Tài nguyên '${req.method} ${req.originalUrl}' không tồn tại trên hệ thống`));
});

// Global Error Handler
app.use(errorHandler);

export default app;
