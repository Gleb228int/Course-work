import { User } from '../models/User.js';
import { createToken } from '../utils/token.js';
import { httpError } from '../utils/httpError.js';
import { hashPassword, comparePassword } from '../utils/password.js';
import { deleteUploadedFile } from '../utils/files.js';
import {
  validateEmail,
  validateUsername,
  validatePasswordChange,
  validateSettingsChanges,
} from '../utils/validators.js';

/** Усі дії виконуються лише над користувачем із токена (req.user) – чужий профіль змінити не можна. */

export async function updateProfile(req, res, next) {
  try {
    const errors = {};
    const emailError = validateEmail(req.body.email);
    const usernameError = validateUsername(req.body.username);
    if (emailError) errors.email = emailError;
    if (usernameError) errors.username = usernameError;
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ code: 'validation_error', message: 'Некоректні дані', errors });
    }

    const email = req.body.email.trim().toLowerCase();
    const username = req.body.username.trim();

    // $ne: себе не рахуємо – значення зайняте лише кимось іншим
    if (await User.exists({ email, _id: { $ne: req.user._id } })) {
      return next(httpError(409, 'email_taken', 'Цей e-mail уже зареєстровано'));
    }
    if (await User.exists({ username, _id: { $ne: req.user._id } })) {
      return next(httpError(409, 'username_taken', 'Це ім’я користувача вже зайняте'));
    }

    req.user.set({ email, username });
    await req.user.save();
    res.json({ user: req.user, token: createToken(req.user.id) });
  } catch (error) {
    next(error);
  }
}

/**
 * Поточний пароль обов’язковий: навіть із чужим відкритим сеансом пароль не змінити, не знаючи
 * старого.
 */
export async function changePassword(req, res, next) {
  try {
    const errors = validatePasswordChange(req.body);
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ code: 'validation_error', message: 'Некоректні дані', errors });
    }

    const isCurrentCorrect = await comparePassword(req.body.currentPassword, req.user.passwordHash);
    if (!isCurrentCorrect) {
      return res.status(400).json({
        code: 'current_password_wrong',
        message: 'Невірний поточний пароль',
        errors: { currentPassword: 'current_password_wrong' },
      });
    }

    req.user.passwordHash = await hashPassword(req.body.newPassword);
    await req.user.save();
    res.json({ token: createToken(req.user.id) });
  } catch (error) {
    next(error);
  }
}

export async function updateSettings(req, res, next) {
  try {
    const errors = validateSettingsChanges(req.body);
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ code: 'validation_error', message: 'Некоректні налаштування', errors });
    }

    for (const key of Object.keys(req.body)) {
      req.user.settings[key] = req.body[key];
    }
    await req.user.save();
    res.json({ user: req.user });
  } catch (error) {
    next(error);
  }
}

/** Старий завантажений аватар видаляється з диска. */
export async function uploadAvatar(req, res, next) {
  try {
    if (!req.file) {
      return next(httpError(400, 'file_required', 'Файл не передано'));
    }
    const oldAvatarUrl = req.user.avatarUrl;
    req.user.avatarUrl = `/uploads/avatars/${req.file.filename}`;
    await req.user.save();
    await deleteUploadedFile(oldAvatarUrl);
    res.json({ user: req.user });
  } catch (error) {
    next(error);
  }
}

export async function removeAvatar(req, res, next) {
  try {
    const oldAvatarUrl = req.user.avatarUrl;
    req.user.avatarUrl = '';
    await req.user.save();
    await deleteUploadedFile(oldAvatarUrl);
    res.json({ user: req.user });
  } catch (error) {
    next(error);
  }
}
