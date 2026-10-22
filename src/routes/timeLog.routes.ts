import { Router } from 'express';
import { TimeLogController } from '../controllers/timeLog.controller';
import { validate } from '../middlewares/validate';
import {
  createTimeLogSchema,
  updateTimeLogSchema,
  getTimeLogByIdSchema,
} from '../schemas/timeLog.schema';

const router = Router();

// GET /api/time-logs/task/:taskId - Lấy danh sách nhật ký thời gian của task
router.get('/task/:taskId', TimeLogController.getTimeLogsByTaskId);

// GET /api/time-logs/:id - Lấy chi tiết 1 nhật ký thời gian
router.get('/:id', validate(getTimeLogByIdSchema), TimeLogController.getTimeLogById);

// POST /api/time-logs - Ghi nhận thời gian làm việc mới
router.post('/', validate(createTimeLogSchema), TimeLogController.createTimeLog);

// PUT /api/time-logs/:id - Cập nhật nhật ký thời gian
router.put('/:id', validate(updateTimeLogSchema), TimeLogController.updateTimeLog);

// DELETE /api/time-logs/:id - Xóa nhật ký thời gian
router.delete('/:id', validate(getTimeLogByIdSchema), TimeLogController.deleteTimeLog);

export default router;
