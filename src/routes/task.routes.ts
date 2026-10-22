import { Router } from 'express';
import { TaskController } from '../controllers/task.controller';
import { validate } from '../middlewares/validate';
import {
  createTaskSchema,
  updateTaskSchema,
  getTaskByIdSchema,
  getTasksQuerySchema,
  updateTaskNoteSchema,
} from '../schemas/task.schema';

const router = Router();

// ===================================================================
// Route đặc biệt: /active-timer (Phải đặt TRƯỚC /:id để tránh trùng khớp)
// ===================================================================
// GET /api/tasks/active-timer - Lấy ra task duy nhất đang trong trạng thái bật đếm giờ
router.get('/active-timer', TaskController.getActiveTimer);

// ===================================================================
// Routes CRUD cơ bản cho Tasks
// ===================================================================
// GET /api/tasks - Lấy danh sách task (hỗ trợ lọc theo ?status=...&tag_id=...&group_id=...&search=...)
router.get('/', validate(getTasksQuerySchema), TaskController.getTasks);

// GET /api/tasks/:id - Lấy chi tiết task kèm tags, note, time logs
router.get('/:id', validate(getTaskByIdSchema), TaskController.getTaskById);

// POST /api/tasks - Tạo task mới
router.post('/', validate(createTaskSchema), TaskController.createTask);

// PUT /api/tasks/:id - Cập nhật task (status, title, tag_id, total_time_spent)
router.put('/:id', validate(updateTaskSchema), TaskController.updateTask);

// DELETE /api/tasks/:id - Xóa task
router.delete('/:id', validate(getTaskByIdSchema), TaskController.deleteTask);

// ===================================================================
// 1. Routes Time Tracking cho từng Task
// ===================================================================
// POST /api/tasks/:id/start-timer - Bắt đầu đếm giờ cho 1 task (tự động pause task khác)
router.post('/:id/start-timer', validate(getTaskByIdSchema), TaskController.startTimer);

// POST /api/tasks/:id/stop-timer - Dừng đếm giờ và cộng dồn thời gian vào task
router.post('/:id/stop-timer', validate(getTaskByIdSchema), TaskController.stopTimer);

// ===================================================================
// 2. Routes Task Notes cho từng Task
// ===================================================================
// GET /api/tasks/:id/note - Lấy nội dung ghi chú của công việc
router.get('/:id/note', validate(getTaskByIdSchema), TaskController.getTaskNote);

// PUT /api/tasks/:id/note - Cập nhật ghi chú (text + json block), kích hoạt is_indexed = false
router.put('/:id/note', validate(updateTaskNoteSchema), TaskController.updateTaskNote);

export default router;
