import { USER_LIMITS, SETTINGS_OPTIONS } from './constants.js';

// Спрощена перевірка за RFC 5321: повний регулярний вираз займає сотні символів і на практиці не
// використовується.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const LOCAL_PART_MAX = 64;

export function validateEmail(email) {
  if (!email || typeof email !== 'string') {
    return 'email_required';
  }
  const value = email.trim();
  if (value.length > USER_LIMITS.EMAIL_MAX) {
    return 'email_too_long';
  }
  if (!EMAIL_PATTERN.test(value)) {
    return 'email_invalid';
  }
  const localPart = value.split('@')[0];
  if (localPart.length > LOCAL_PART_MAX) {
    return 'email_invalid';
  }
  return null;
}

export function validateUsername(username) {
  if (!username || typeof username !== 'string' || username.trim() === '') {
    return 'username_required';
  }
  const length = username.trim().length;
  if (length < USER_LIMITS.USERNAME_MIN) {
    return 'username_too_short';
  }
  if (length > USER_LIMITS.USERNAME_MAX) {
    return 'username_too_long';
  }
  return null;
}

export function validatePassword(password) {
  if (!password || typeof password !== 'string') {
    return 'password_required';
  }
  if (password.length < USER_LIMITS.PASSWORD_MIN) {
    return 'password_too_short';
  }
  if (password.length > USER_LIMITS.PASSWORD_MAX) {
    return 'password_too_long';
  }
  // \p{Lu} – будь-яка велика літера (зокрема кирилиця), \p{Ll} – мала
  const hasUpper = /\p{Lu}/u.test(password);
  const hasLower = /\p{Ll}/u.test(password);
  const hasDigit = /\d/.test(password);
  if (!hasUpper || !hasLower || !hasDigit) {
    return 'password_weak';
  }
  return null;
}

export function validateRegisterData(data) {
  const errors = {};

  const emailError = validateEmail(data.email);
  if (emailError) errors.email = emailError;

  const usernameError = validateUsername(data.username);
  if (usernameError) errors.username = usernameError;

  const passwordError = validatePassword(data.password);
  if (passwordError) errors.password = passwordError;

  if (data.password !== data.confirmPassword) {
    errors.confirmPassword = 'passwords_mismatch';
  }

  return errors;
}

/**
 * Невідомі ключі й неправильні значення відкидаються – так при реєстрації зберігаються лише коректні
 * налаштування гостя.
 */
export function pickValidSettings(settings) {
  const result = {};
  if (!settings || typeof settings !== 'object') return result;
  for (const key of Object.keys(SETTINGS_OPTIONS)) {
    if (SETTINGS_OPTIONS[key].includes(settings[key])) {
      result[key] = settings[key];
    }
  }
  return result;
}

export function validateSettingsChanges(changes) {
  const errors = {};
  const keys = Object.keys(changes || {});
  if (keys.length === 0) {
    errors.settings = 'settings_empty';
  }
  for (const key of keys) {
    if (!SETTINGS_OPTIONS[key]) errors[key] = 'setting_unknown';
    else if (!SETTINGS_OPTIONS[key].includes(changes[key])) errors[key] = 'setting_invalid';
  }
  return errors;
}

export function validatePasswordChange(data) {
  const errors = {};
  if (!data.currentPassword || typeof data.currentPassword !== 'string') {
    errors.currentPassword = 'password_required';
  }
  const newPasswordError = validatePassword(data.newPassword);
  if (newPasswordError) {
    errors.newPassword = newPasswordError;
  } else if (data.newPassword === data.currentPassword) {
    errors.newPassword = 'password_same';
  }
  if (data.newPassword !== data.confirmPassword) {
    errors.confirmPassword = 'passwords_mismatch';
  }
  return errors;
}

/** Складність пароля під час входу не перевіряємо – це робиться при реєстрації. */
export function validateLoginData(data) {
  const errors = {};
  if (!data.email || typeof data.email !== 'string') {
    errors.email = 'email_required';
  }
  if (!data.password || typeof data.password !== 'string') {
    errors.password = 'password_required';
  }
  return errors;
}
