import jwt from 'jsonwebtoken';

/** У токен кладемо лише id користувача – решту дані сервер бере з БД. */
export function createToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

export function verifyToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}
