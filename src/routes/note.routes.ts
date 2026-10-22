import { Router } from 'express';
import { NoteController } from '../controllers/note.controller';
import { validate } from '../middlewares/validate';
import {
  createNoteSchema,
  updateNoteSchema,
  getNoteByIdSchema,
} from '../schemas/note.schema';

const router = Router();

// GET /api/notes/task/:taskId - Lấy danh sách ghi chú của 1 task
router.get('/task/:taskId', NoteController.getNotesByTaskId);

// GET /api/notes/:id - Lấy chi tiết ghi chú
router.get('/:id', validate(getNoteByIdSchema), NoteController.getNoteById);

// POST /api/notes - Tạo ghi chú mới
router.post('/', validate(createNoteSchema), NoteController.createNote);

// PUT /api/notes/:id - Cập nhật ghi chú (content_json, content_text)
router.put('/:id', validate(updateNoteSchema), NoteController.updateNote);

// DELETE /api/notes/:id - Xóa ghi chú
router.delete('/:id', validate(getNoteByIdSchema), NoteController.deleteNote);

export default router;
