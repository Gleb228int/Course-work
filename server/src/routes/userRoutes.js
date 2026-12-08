import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { passwordChangeLimiter } from '../middleware/rateLimit.js';
import { createImageUpload } from '../middleware/upload.js';
import {
  updateProfile,
  changePassword,
  updateSettings,
  uploadAvatar,
  removeAvatar,
} from '../controllers/userController.js';

const router = Router();

router.use(requireAuth);

router.put('/me/profile', updateProfile);
// Обмежувач невдалих спроб (як у входу, але зі своїм лічильником):
// захищає від перебору поточного пароля, якщо хтось отримав доступ до відкритого сеансу
router.put('/me/password', passwordChangeLimiter, changePassword);
router.patch('/me/settings', updateSettings);
router.post('/me/avatar', createImageUpload('avatars'), uploadAvatar);
router.delete('/me/avatar', removeAvatar);

export default router;
