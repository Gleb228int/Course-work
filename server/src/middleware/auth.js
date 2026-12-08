import { verifyToken } from '../utils/token.js';
import { User } from '../models/User.js';

/**
 * Id власника даних контролери беруть ЛИШЕ з req.user (а не з тіла запиту) – на цьому тримається
 * ізоляція даних.
 */
export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';

  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ code: 'auth_required', message: 'Потрібна авторизація' });
  }
  const token = header.slice('Bearer '.length);

  try {
    const payload = verifyToken(token);

    const user = await User.findById(payload.id);
    if (!user) {
      return res.status(401).json({ code: 'auth_required', message: 'Користувача не знайдено' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ code: 'token_invalid', message: 'Недійсний токен' });
  }
}
