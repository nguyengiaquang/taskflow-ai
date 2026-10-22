import { Router } from 'express';
import groupRoutes from './group.routes';
import tagRoutes from './tag.routes';
import taskRoutes from './task.routes';
import noteRoutes from './note.routes';
import timeLogRoutes from './timeLog.routes';
import userSettingsRoutes from './userSettings.routes';
import ragRoutes from './rag.routes';

const router = Router();

// Gắn các routes nghiệp vụ
router.use('/groups', groupRoutes);
router.use('/tags', tagRoutes);
router.use('/tasks', taskRoutes);
router.use('/notes', noteRoutes);
router.use('/time-logs', timeLogRoutes);
router.use('/settings', userSettingsRoutes);
router.use('/rag', ragRoutes);

export default router;
