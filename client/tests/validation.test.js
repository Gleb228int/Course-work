import { describe, it, expect } from 'vitest';
import { validateAuthForm, getPasswordRules, validateEmail } from '../src/utils/validation.js';
import { getInitials } from '../src/utils/format.js';
import { translateError } from '../src/i18n/translateError.js';
import { translations } from '../src/i18n/translations.js';

const validRegister = { email: 'a@b.com', username: 'Alex', password: 'Secret123', confirmPassword: 'Secret123' };

describe('клієнтська перевірка', () => {
  it('коректна форма реєстрації не містить помилок', () => {
    expect(validateAuthForm('register', validRegister)).toEqual({});
  });

  it('форма входу не перевіряє складність пароля та ім’я', () => {
    expect(validateAuthForm('login', { ...validRegister, username: '', password: 'x' })).toEqual({});
  });

  it('порожня форма входу вимагає e-mail і пароль', () => {
    expect(validateAuthForm('login', { email: '', username: '', password: '', confirmPassword: '' })).toEqual({
      email: 'email_required',
      password: 'password_required',
    });
  });

  it('підтвердження пароля, що не збігається, дає помилку', () => {
    const errors = validateAuthForm('register', { ...validRegister, confirmPassword: 'Secret124' });
    expect(errors).toEqual({ confirmPassword: 'passwords_mismatch' });
  });

  it('e-mail з пробілами по краях вважається коректним (обрізається)', () => {
    expect(validateEmail('  a@b.com ')).toBeNull();
  });

  it('getPasswordRules перевіряє кожне правило окремо', () => {
    expect(getPasswordRules('abc')).toEqual({ length: false, upper: false, lower: true, digit: false });
    expect(getPasswordRules('Abcdefg1')).toEqual({ length: true, upper: true, lower: true, digit: true });
  });
});

describe('допоміжні функції', () => {
  it('getInitials бере перші літери двох слів або дві літери одного', () => {
    expect(getInitials('Alex Morgan')).toBe('AM');
    expect(getInitials('alex')).toBe('AL');
  });

  it('translateError повертає загальний текст для невідомого коду', () => {
    const t = (key) => translations.en[key] ?? key;
    expect(translateError(t, 'email_taken')).toBe('This email is already registered');
    expect(translateError(t, 'some_new_code')).toBe('Something went wrong. Please try again.');
  });

  it('обидві мови мають однаковий набір ключів (жоден переклад не пропущено)', () => {
    expect(Object.keys(translations.en).sort()).toEqual(Object.keys(translations.uk).sort());
  });
});
