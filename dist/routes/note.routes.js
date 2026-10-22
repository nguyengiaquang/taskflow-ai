"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const note_controller_1 = require("../controllers/note.controller");
const validate_1 = require("../middlewares/validate");
const note_schema_1 = require("../schemas/note.schema");
const router = (0, express_1.Router)();
// GET /api/notes/task/:taskId - Lấy danh sách ghi chú của 1 task
router.get('/task/:taskId', note_controller_1.NoteController.getNotesByTaskId);
// GET /api/notes/:id - Lấy chi tiết ghi chú
router.get('/:id', (0, validate_1.validate)(note_schema_1.getNoteByIdSchema), note_controller_1.NoteController.getNoteById);
// POST /api/notes - Tạo ghi chú mới
router.post('/', (0, validate_1.validate)(note_schema_1.createNoteSchema), note_controller_1.NoteController.createNote);
// PUT /api/notes/:id - Cập nhật ghi chú (content_json, content_text)
router.put('/:id', (0, validate_1.validate)(note_schema_1.updateNoteSchema), note_controller_1.NoteController.updateNote);
// DELETE /api/notes/:id - Xóa ghi chú
router.delete('/:id', (0, validate_1.validate)(note_schema_1.getNoteByIdSchema), note_controller_1.NoteController.deleteNote);
exports.default = router;
