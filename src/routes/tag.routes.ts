import { Router } from 'express';
import { TagController } from '../controllers/tag.controller';
import { validate } from '../middlewares/validate';
import {
  createTagSchema,
  updateTagSchema,
  getTagByIdSchema,
  getTagsQuerySchema,
} from '../schemas/tag.schema';

const router = Router();

// GET /api/tags - Lấy tất cả nhãn (có thể filter theo query ?group_id=...)
router.get('/', validate(getTagsQuerySchema), TagController.getAllTags);

// GET /api/tags/:id - Lấy chi tiết nhãn theo id
router.get('/:id', validate(getTagByIdSchema), TagController.getTagById);

// POST /api/tags - Tạo nhãn mới
router.post('/', validate(createTagSchema), TagController.createTag);

// PUT /api/tags/:id - Cập nhật nhãn
router.put('/:id', validate(updateTagSchema), TagController.updateTag);

// DELETE /api/tags/:id - Xóa nhãn
router.delete('/:id', validate(getTagByIdSchema), TagController.deleteTag);

export default router;
