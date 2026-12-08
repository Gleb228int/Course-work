import { User } from '../models/User.js';
import { createToken } from '../utils/token.js';
import { httpError } from '../utils/httpError.js';
import { hashPassword, comparePassword } from '../utils/password.js';
import { validateRegisterData, validateLoginData, pickValidSettings } from '../utils/validators.js';

export async function register(req, res, next) {
  try {
    // Клієнтській перевірці довіряти не можна – перевіряємо повторно
    const errors = validateRegisterData(req.body);
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ code: 'validation_error', message: 'Некоректні дані', errors });
    }

    const email = req.body.email.trim().toLowerCase();
    const username = req.body.username.trim();

    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      return next(httpError(409, 'email_taken', 'Цей e-mail уже зареєстровано'));
    }
    const existingUsername = await User.findOne({ username });
    if (existingUsername) {
      return next(httpError(409, 'username_taken', 'Це ім’я користувача вже зайняте'));
    }

    const passwordHash = await hashPassword(req.body.password);
    const settings = pickValidSettings(req.body.settings);
    const user = await User.create({ email, username, passwordHash, settings });

    const token = createToken(user.id);
    res.status(201).json({ token, user });
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const errors = validateLoginData(req.body);
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ code: 'validation_error', message: 'Некоректні дані', errors });
    }

    const email = req.body.email.trim().toLowerCase();
    const user = await User.findOne({ email });

    // Порівнюємо введений пароль із хешем із БД.
    // Якщо користувача немає – відповідаємо ТІЄЮ САМОЮ помилкою, що й при невірному паролі,
    // щоб зловмисник не міг дізнатися, які e-mail зареєстровані.
    const passwordMatches = user ? await comparePassword(req.body.password, user.passwordHash) : false;
    if (!passwordMatches) {
      return next(httpError(401, 'invalid_credentials', 'Невірний e-mail або пароль'));
    }

    const token = createToken(user.id);
    res.json({ token, user });
  } catch (error) {
    next(error);
  }
}

export async function getMe(req, res) {
  res.json({ user: req.user });
}
