import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import dotenv from 'dotenv';
import apiRoutes from './routes';
import { errorHandler } from './middlewares/errorHandler';
import { ApiError } from './utils/apiError';
import { optionalAuth } from './middlewares/auth.middleware';

// Nạp biến môi trường từ .env
dotenv.config();

const app: Application = express();

// Cấu hình CORS cho phép truyền credentials và cookies
const allowedOrigins = [
  process.env.CLIENT_URL || 'http://localhost:3000',
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173',
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(null, true);
      }
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);

// Logging request ở môi trường development
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Cookie parser middleware (phục vụ xác thực JWT qua HTTP-only cookies)
app.use(cookieParser());

// Tự động giải mã JWT cookie (nếu có) và gán req.user cho toàn bộ API
app.use(optionalAuth);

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
