import { describe, it, expect } from 'vitest';
import {
  validateEmail,
  validateUsername,
  validatePassword,
  validateRegisterData,
} from '../src/utils/validators.js';

describe('validateEmail', () => {
  it('приймає коректні адреси', () => {
    expect(validateEmail('user@example.com')).toBeNull();
    expect(validateEmail('first.last+tag@mail.co.uk')).toBeNull();
  });

  it('відхиляє порожнє значення і невірний формат', () => {
    expect(validateEmail('')).toBe('email_required');
    expect(validateEmail('userexample.com')).toBe('email_invalid');
    expect(validateEmail('user@example')).toBe('email_invalid');
    expect(validateEmail('us er@example.com')).toBe('email_invalid');
  });

  it('відхиляє задовгу адресу (> 254) і локальну частину > 64', () => {
    expect(validateEmail('a'.repeat(250) + '@x.com')).toBe('email_too_long');
    expect(validateEmail('a'.repeat(65) + '@x.com')).toBe('email_invalid');
  });
});

describe('validateUsername', () => {
  it('перевіряє довжину 2–50 символів', () => {
    expect(validateUsername('Al')).toBeNull();
    expect(validateUsername('A')).toBe('username_too_short');
    expect(validateUsername('a'.repeat(51))).toBe('username_too_long');
    expect(validateUsername('   ')).toBe('username_required');
  });
});

describe('validatePassword', () => {
  it('приймає пароль із великою, малою літерою і цифрою', () => {
    expect(validatePassword('Secret123')).toBeNull();
    expect(validatePassword('Пароль123')).toBeNull();
  });

  it('відхиляє короткий, довгий і простий пароль', () => {
    expect(validatePassword('Ab1')).toBe('password_too_short');
    expect(validatePassword('Ab1' + 'x'.repeat(126))).toBe('password_too_long');
    expect(validatePassword('alllowercase1')).toBe('password_weak');
    expect(validatePassword('NoDigitsHere')).toBe('password_weak');
  });
});

describe('validateRegisterData', () => {
  it('повертає порожній об’єкт для коректних даних', () => {
    const data = { email: 'a@b.com', username: 'Alex', password: 'Secret123', confirmPassword: 'Secret123' };
    expect(validateRegisterData(data)).toEqual({});
  });

  it('збирає помилки всіх полів одразу', () => {
    const errors = validateRegisterData({ email: 'bad', username: 'A', password: '123', confirmPassword: '321' });
    expect(Object.keys(errors).sort()).toEqual(['confirmPassword', 'email', 'password', 'username']);
    expect(errors.confirmPassword).toBe('passwords_mismatch');
  });
});
