"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const group_controller_1 = require("../controllers/group.controller");
const validate_1 = require("../middlewares/validate");
const group_schema_1 = require("../schemas/group.schema");
const router = (0, express_1.Router)();
// GET /api/groups - Lấy tất cả nhóm
router.get('/', group_controller_1.GroupController.getAllGroups);
// GET /api/groups/:id - Lấy chi tiết nhóm theo id
router.get('/:id', (0, validate_1.validate)(group_schema_1.getGroupByIdSchema), group_controller_1.GroupController.getGroupById);
// POST /api/groups - Tạo nhóm mới
router.post('/', (0, validate_1.validate)(group_schema_1.createGroupSchema), group_controller_1.GroupController.createGroup);
// PUT /api/groups/:id - Cập nhật nhóm
router.put('/:id', (0, validate_1.validate)(group_schema_1.updateGroupSchema), group_controller_1.GroupController.updateGroup);
// DELETE /api/groups/:id - Xóa nhóm
router.delete('/:id', (0, validate_1.validate)(group_schema_1.getGroupByIdSchema), group_controller_1.GroupController.deleteGroup);
exports.default = router;
