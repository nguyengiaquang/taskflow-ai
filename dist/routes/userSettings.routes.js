"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const userSettings_controller_1 = require("../controllers/userSettings.controller");
const validate_1 = require("../middlewares/validate");
const userSettings_schema_1 = require("../schemas/userSettings.schema");
const router = (0, express_1.Router)();
// GET /api/settings - Lấy cấu hình người dùng
router.get('/', userSettings_controller_1.UserSettingsController.getSettings);
// PUT /api/settings - Cập nhật cấu hình người dùng (Gemini API key, system instruction)
router.put('/', (0, validate_1.validate)(userSettings_schema_1.updateUserSettingsSchema), userSettings_controller_1.UserSettingsController.updateSettings);
exports.default = router;
