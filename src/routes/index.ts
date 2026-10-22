import { Router } from 'express';
import groupRoutes from './group.routes';
import tagRoutes from './tag.routes';
import taskRoutes from './task.routes';
import noteRoutes from './note.routes';
import timeLogRoutes from './timeLog.routes';
import userSettingsRoutes from './userSettings.routes';
import ragRoutes from './rag.routes';
import authRoutes from './auth.routes';
import { requireAuth } from '../middlewares/auth.middleware';

const router = Router();

// Route công khai (Public routes)
router.use('/auth', authRoutes);

// Toàn bộ routes nghiệp vụ bên dưới yêu cầu đăng nhập bắt buộc (Strict Authentication - Phương án 1)
router.use('/groups', requireAuth, groupRoutes);
router.use('/tags', requireAuth, tagRoutes);
router.use('/tasks', requireAuth, taskRoutes);
router.use('/notes', requireAuth, noteRoutes);
router.use('/time-logs', requireAuth, timeLogRoutes);
router.use('/settings', requireAuth, userSettingsRoutes);
router.use('/rag', requireAuth, ragRoutes);

export default router;
