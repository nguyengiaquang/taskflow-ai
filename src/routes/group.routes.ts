import { Router } from 'express';
import { GroupController } from '../controllers/group.controller';
import { validate } from '../middlewares/validate';
import {
  createGroupSchema,
  updateGroupSchema,
  getGroupByIdSchema,
} from '../schemas/group.schema';

const router = Router();

// GET /api/groups - Lấy tất cả nhóm
router.get('/', GroupController.getAllGroups);

// GET /api/groups/:id - Lấy chi tiết nhóm theo id
router.get('/:id', validate(getGroupByIdSchema), GroupController.getGroupById);

// POST /api/groups - Tạo nhóm mới
router.post('/', validate(createGroupSchema), GroupController.createGroup);

// PUT /api/groups/:id - Cập nhật nhóm
router.put('/:id', validate(updateGroupSchema), GroupController.updateGroup);

// DELETE /api/groups/:id - Xóa nhóm
router.delete('/:id', validate(getGroupByIdSchema), GroupController.deleteGroup);

export default router;
