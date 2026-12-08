import { USER_LIMITS } from '../constants/limits.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEmail(email) {
  const value = email.trim();
  if (value === '') return 'email_required';
  if (value.length > USER_LIMITS.EMAIL_MAX) return 'email_too_long';
  if (!EMAIL_PATTERN.test(value)) return 'email_invalid';
  if (value.split('@')[0].length > USER_LIMITS.EMAIL_LOCAL_PART_MAX) return 'email_invalid';
  return null;
}

export function validateUsername(username) {
  const length = username.trim().length;
  if (length === 0) return 'username_required';
  if (length < USER_LIMITS.USERNAME_MIN) return 'username_too_short';
  if (length > USER_LIMITS.USERNAME_MAX) return 'username_too_long';
  return null;
}

export function getPasswordRules(password) {
  return {
    length: password.length >= USER_LIMITS.PASSWORD_MIN,
    upper: /\p{Lu}/u.test(password),
    lower: /\p{Ll}/u.test(password),
    digit: /\d/.test(password),
  };
}

export function validatePassword(password) {
  if (password === '') return 'password_required';
  if (password.length < USER_LIMITS.PASSWORD_MIN) return 'password_too_short';
  if (password.length > USER_LIMITS.PASSWORD_MAX) return 'password_too_long';
  const rules = getPasswordRules(password);
  if (!rules.upper || !rules.lower || !rules.digit) return 'password_weak';
  return null;
}

export function validateAuthForm(mode, values) {
  const errors = {};

  const emailError = validateEmail(values.email);
  if (emailError) errors.email = emailError;

  if (mode === 'login') {
    // Під час входу складність пароля не перевіряємо – це робиться при реєстрації.
    if (values.password === '') errors.password = 'password_required';
    return errors;
  }

  const usernameError = validateUsername(values.username);
  if (usernameError) errors.username = usernameError;

  const passwordError = validatePassword(values.password);
  if (passwordError) errors.password = passwordError;

  if (values.confirmPassword !== values.password || values.confirmPassword === '') {
    errors.confirmPassword = 'passwords_mismatch';
  }

  return errors;
}
