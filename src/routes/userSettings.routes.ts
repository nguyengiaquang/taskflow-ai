import { Router } from 'express';
import { UserSettingsController } from '../controllers/userSettings.controller';
import { validate } from '../middlewares/validate';
import { updateUserSettingsSchema, testApiKeySchema } from '../schemas/userSettings.schema';

const router = Router();

// GET /api/settings - Lấy cấu hình người dùng
router.get('/', UserSettingsController.getSettings);

// PUT /api/settings - Cập nhật cấu hình người dùng (Gemini API key, system instruction)
router.put('/', validate(updateUserSettingsSchema), UserSettingsController.updateSettings);

// POST /api/settings/test-key - Kiểm tra tính hợp lệ của Gemini API key
router.post('/test-key', validate(testApiKeySchema), UserSettingsController.testApiKey);

export default router;
