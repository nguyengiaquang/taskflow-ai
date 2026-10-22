"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const task_controller_1 = require("../controllers/task.controller");
const validate_1 = require("../middlewares/validate");
const task_schema_1 = require("../schemas/task.schema");
const router = (0, express_1.Router)();
// ===================================================================
// Route đặc biệt: /active-timer (Phải đặt TRƯỚC /:id để tránh trùng khớp)
// ===================================================================
// GET /api/tasks/active-timer - Lấy ra task duy nhất đang trong trạng thái bật đếm giờ
router.get('/active-timer', task_controller_1.TaskController.getActiveTimer);
// ===================================================================
// Routes CRUD cơ bản cho Tasks
// ===================================================================
// GET /api/tasks - Lấy danh sách task (hỗ trợ lọc theo ?status=...&tag_id=...&group_id=...&search=...)
router.get('/', (0, validate_1.validate)(task_schema_1.getTasksQuerySchema), task_controller_1.TaskController.getTasks);
// GET /api/tasks/:id - Lấy chi tiết task kèm tags, note, time logs
router.get('/:id', (0, validate_1.validate)(task_schema_1.getTaskByIdSchema), task_controller_1.TaskController.getTaskById);
// POST /api/tasks - Tạo task mới
router.post('/', (0, validate_1.validate)(task_schema_1.createTaskSchema), task_controller_1.TaskController.createTask);
// PUT /api/tasks/:id - Cập nhật task (status, title, tag_id, total_time_spent)
router.put('/:id', (0, validate_1.validate)(task_schema_1.updateTaskSchema), task_controller_1.TaskController.updateTask);
// DELETE /api/tasks/:id - Xóa task
router.delete('/:id', (0, validate_1.validate)(task_schema_1.getTaskByIdSchema), task_controller_1.TaskController.deleteTask);
// ===================================================================
// 1. Routes Time Tracking cho từng Task
// ===================================================================
// POST /api/tasks/:id/start-timer - Bắt đầu đếm giờ cho 1 task (tự động pause task khác)
router.post('/:id/start-timer', (0, validate_1.validate)(task_schema_1.getTaskByIdSchema), task_controller_1.TaskController.startTimer);
// POST /api/tasks/:id/stop-timer - Dừng đếm giờ và cộng dồn thời gian vào task
router.post('/:id/stop-timer', (0, validate_1.validate)(task_schema_1.getTaskByIdSchema), task_controller_1.TaskController.stopTimer);
// ===================================================================
// 2. Routes Task Notes cho từng Task
// ===================================================================
// GET /api/tasks/:id/note - Lấy nội dung ghi chú của công việc
router.get('/:id/note', (0, validate_1.validate)(task_schema_1.getTaskByIdSchema), task_controller_1.TaskController.getTaskNote);
// PUT /api/tasks/:id/note - Cập nhật ghi chú (text + json block), kích hoạt is_indexed = false
router.put('/:id/note', (0, validate_1.validate)(task_schema_1.updateTaskNoteSchema), task_controller_1.TaskController.updateTaskNote);
exports.default = router;
