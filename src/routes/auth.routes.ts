import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { validate } from '../middlewares/validate';
import { requireAuth } from '../middlewares/auth.middleware';
import { registerSchema, loginSchema, updateProfileSchema } from '../schemas/auth.schema';

const router = Router();

// Route công khai
router.post('/register', validate(registerSchema), AuthController.register);
router.post('/login', validate(loginSchema), AuthController.login);
router.post('/logout', AuthController.logout);

// Route yêu cầu xác thực
router.get('/me', requireAuth, AuthController.getMe);
router.patch('/me', requireAuth, validate(updateProfileSchema), AuthController.updateProfile);

export default router;
