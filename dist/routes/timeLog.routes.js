"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const timeLog_controller_1 = require("../controllers/timeLog.controller");
const validate_1 = require("../middlewares/validate");
const timeLog_schema_1 = require("../schemas/timeLog.schema");
const router = (0, express_1.Router)();
// GET /api/time-logs/task/:taskId - Lấy danh sách nhật ký thời gian của task
router.get('/task/:taskId', timeLog_controller_1.TimeLogController.getTimeLogsByTaskId);
// GET /api/time-logs/:id - Lấy chi tiết 1 nhật ký thời gian
router.get('/:id', (0, validate_1.validate)(timeLog_schema_1.getTimeLogByIdSchema), timeLog_controller_1.TimeLogController.getTimeLogById);
// POST /api/time-logs - Ghi nhận thời gian làm việc mới
router.post('/', (0, validate_1.validate)(timeLog_schema_1.createTimeLogSchema), timeLog_controller_1.TimeLogController.createTimeLog);
// PUT /api/time-logs/:id - Cập nhật nhật ký thời gian
router.put('/:id', (0, validate_1.validate)(timeLog_schema_1.updateTimeLogSchema), timeLog_controller_1.TimeLogController.updateTimeLog);
// DELETE /api/time-logs/:id - Xóa nhật ký thời gian
router.delete('/:id', (0, validate_1.validate)(timeLog_schema_1.getTimeLogByIdSchema), timeLog_controller_1.TimeLogController.deleteTimeLog);
exports.default = router;
