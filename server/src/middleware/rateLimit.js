import rateLimit from 'express-rate-limit';
import { LOGIN_RATE_LIMIT } from '../utils/constants.js';

/**
 * Рахуються лише НЕВДАЛІ спроби (skipSuccessfulRequests), тому звичайний користувач ліміту не
 * помітить.
 */
function createPasswordLimiter() {
  return rateLimit({
    windowMs: LOGIN_RATE_LIMIT.WINDOW_MS,
    limit: LOGIN_RATE_LIMIT.MAX_ATTEMPTS,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { code: 'too_many_attempts', message: 'Забагато спроб. Спробуйте пізніше.' },
  });
}

export const loginLimiter = createPasswordLimiter();

/** Окремий лічильник, щоб не заважати входу */
export const passwordChangeLimiter = createPasswordLimiter();
