import { Router } from 'express';
import { UserSettingsController } from '../controllers/userSettings.controller';
import { validate } from '../middlewares/validate';
import { updateUserSettingsSchema } from '../schemas/userSettings.schema';

const router = Router();

// GET /api/settings - Lấy cấu hình người dùng
router.get('/', UserSettingsController.getSettings);

// PUT /api/settings - Cập nhật cấu hình người dùng (Gemini API key, system instruction)
router.put('/', validate(updateUserSettingsSchema), UserSettingsController.updateSettings);

export default router;
