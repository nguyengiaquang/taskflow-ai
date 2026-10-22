"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const tag_controller_1 = require("../controllers/tag.controller");
const validate_1 = require("../middlewares/validate");
const tag_schema_1 = require("../schemas/tag.schema");
const router = (0, express_1.Router)();
// GET /api/tags - Lấy tất cả nhãn (có thể filter theo query ?group_id=...)
router.get('/', (0, validate_1.validate)(tag_schema_1.getTagsQuerySchema), tag_controller_1.TagController.getAllTags);
// GET /api/tags/:id - Lấy chi tiết nhãn theo id
router.get('/:id', (0, validate_1.validate)(tag_schema_1.getTagByIdSchema), tag_controller_1.TagController.getTagById);
// POST /api/tags - Tạo nhãn mới
router.post('/', (0, validate_1.validate)(tag_schema_1.createTagSchema), tag_controller_1.TagController.createTag);
// PUT /api/tags/:id - Cập nhật nhãn
router.put('/:id', (0, validate_1.validate)(tag_schema_1.updateTagSchema), tag_controller_1.TagController.updateTag);
// DELETE /api/tags/:id - Xóa nhãn
router.delete('/:id', (0, validate_1.validate)(tag_schema_1.getTagByIdSchema), tag_controller_1.TagController.deleteTag);
exports.default = router;
