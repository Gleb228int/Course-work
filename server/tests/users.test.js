import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import fs from 'fs';
import path from 'path';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { UPLOADS_ROOT } from '../src/config/paths.js';
import { createUserAndToken, TINY_PNG } from './helpers.js';

const app = createApp();
let token;

function asUser(method, url, userToken = token) {
  return request(app)[method](url).set('Authorization', `Bearer ${userToken}`);
}

beforeEach(async () => {
  ({ token } = await createUserAndToken(app, 'alex'));
});

describe('Налаштування', () => {
  it('новий користувач отримує налаштування за замовчуванням', async () => {
    const res = await asUser('get', '/api/auth/me');
    expect(res.body.user.settings).toEqual({ language: 'uk', theme: 'system', accentColor: 'zinc', fontSize: 'medium' });
  });

  it('під час реєстрації зберігаються допустимі налаштування гостя, сміття відкидається', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'en@example.com', username: 'English', password: 'Secret123', confirmPassword: 'Secret123',
      settings: { language: 'en', theme: 'neon', hacked: true },
    });
    expect(res.body.user.settings).toEqual({ language: 'en', theme: 'system', accentColor: 'zinc', fontSize: 'medium' });
  });

  it('PATCH змінює лише передані налаштування', async () => {
    const res = await asUser('patch', '/api/users/me/settings').send({ theme: 'dark', accentColor: 'violet' });
    expect(res.status).toBe(200);
    expect(res.body.user.settings).toEqual({ language: 'uk', theme: 'dark', accentColor: 'violet', fontSize: 'medium' });
  });

  it('невідоме налаштування, невірне значення і порожній запит – 400', async () => {
    const bad = await asUser('patch', '/api/users/me/settings').send({ theme: 'neon', volume: 11 });
    expect(bad.status).toBe(400);
    expect(bad.body.errors).toEqual({ theme: 'setting_invalid', volume: 'setting_unknown' });

    const empty = await asUser('patch', '/api/users/me/settings').send({});
    expect(empty.body.errors).toEqual({ settings: 'settings_empty' });
  });
});

describe('Профіль', () => {
  it('змінює ім’я та e-mail, повертає новий робочий токен', async () => {
    const res = await asUser('put', '/api/users/me/profile').send({ username: 'Alex Morgan', email: 'NEW@Example.com' });

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ username: 'Alex Morgan', email: 'new@example.com' });
    const me = await asUser('get', '/api/auth/me', res.body.token);
    expect(me.body.user.username).toBe('Alex Morgan');
  });

  it('можна зберегти власні ім’я та e-mail (не вважається «зайнятим»)', async () => {
    const res = await asUser('put', '/api/users/me/profile').send({ username: 'alex', email: 'alex@example.com' });
    expect(res.status).toBe(200);
  });

  it('чужі e-mail та ім’я – 409; невірний формат – 400', async () => {
    await createUserAndToken(app, 'bob');
    const takenEmail = await asUser('put', '/api/users/me/profile').send({ username: 'alex', email: 'bob@example.com' });
    expect(takenEmail.body.code).toBe('email_taken');
    const takenName = await asUser('put', '/api/users/me/profile').send({ username: 'bob', email: 'alex@example.com' });
    expect(takenName.body.code).toBe('username_taken');

    const invalid = await asUser('put', '/api/users/me/profile').send({ username: 'A', email: 'bad' });
    expect(invalid.body.errors).toEqual({ username: 'username_too_short', email: 'email_invalid' });
  });
});

describe('Зміна пароля', () => {
  const change = (data) => asUser('put', '/api/users/me/password').send(data);

  it('з правильним поточним паролем – вхід працює лише з новим', async () => {
    const res = await change({ currentPassword: 'Secret123', newPassword: 'NewSecret456', confirmPassword: 'NewSecret456' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTypeOf('string');

    const oldLogin = await request(app).post('/api/auth/login').send({ email: 'alex@example.com', password: 'Secret123' });
    expect(oldLogin.status).toBe(401);
    const newLogin = await request(app).post('/api/auth/login').send({ email: 'alex@example.com', password: 'NewSecret456' });
    expect(newLogin.status).toBe(200);
  });

  it('невірний поточний пароль – 400, пароль не змінюється', async () => {
    const res = await change({ currentPassword: 'Wrong123', newPassword: 'NewSecret456', confirmPassword: 'NewSecret456' });
    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual({ currentPassword: 'current_password_wrong' });

    const login = await request(app).post('/api/auth/login').send({ email: 'alex@example.com', password: 'Secret123' });
    expect(login.status).toBe(200);
  });

  it('перевіряє складність, збіг і відмінність від поточного', async () => {
    const weak = await change({ currentPassword: 'Secret123', newPassword: 'weak', confirmPassword: 'weak' });
    expect(weak.body.errors.newPassword).toBe('password_too_short');

    const mismatch = await change({ currentPassword: 'Secret123', newPassword: 'NewSecret456', confirmPassword: 'Other456A' });
    expect(mismatch.body.errors.confirmPassword).toBe('passwords_mismatch');

    const same = await change({ currentPassword: 'Secret123', newPassword: 'Secret123', confirmPassword: 'Secret123' });
    expect(same.body.errors.newPassword).toBe('password_same');
  });
});

describe('Аватар', () => {
  const fileOnDisk = (url) => path.join(UPLOADS_ROOT, url.replace('/uploads/', ''));
  const upload = () => asUser('post', '/api/users/me/avatar').attach('image', TINY_PNG, { filename: 'me.png', contentType: 'image/png' });

  it('завантаження, заміна (старий файл видаляється) і видалення аватара', async () => {
    const first = await upload();
    expect(first.status).toBe(200);
    expect(first.body.user.avatarUrl).toMatch(/^\/uploads\/avatars\/[0-9a-f]{32}\.png$/);

    const second = await upload();
    expect(fs.existsSync(fileOnDisk(first.body.user.avatarUrl))).toBe(false);
    expect(fs.existsSync(fileOnDisk(second.body.user.avatarUrl))).toBe(true);

    const removed = await asUser('delete', '/api/users/me/avatar');
    expect(removed.body.user.avatarUrl).toBe('');
    expect(fs.existsSync(fileOnDisk(second.body.user.avatarUrl))).toBe(false);
  });

  it('не зображення – 400', async () => {
    const res = await asUser('post', '/api/users/me/avatar').attach('image', Buffer.from('x'), { filename: 'a.txt', contentType: 'text/plain' });
    expect(res.body.code).toBe('file_type_invalid');
  });
});

describe('Безпека профілю', () => {
  it('без токена всі маршрути профілю – 401', async () => {
    expect((await request(app).put('/api/users/me/profile')).status).toBe(401);
    expect((await request(app).put('/api/users/me/password')).status).toBe(401);
    expect((await request(app).patch('/api/users/me/settings')).status).toBe(401);
  });

  it('зміни стосуються лише власника токена', async () => {
    await createUserAndToken(app, 'bob');
    await asUser('patch', '/api/users/me/settings').send({ theme: 'dark' });
    const bob = await User.findOne({ username: 'bob' });
    expect(bob.settings.theme).toBe('system');
  });

  it('відповіді ніколи не містять хешу пароля', async () => {
    const res = await asUser('patch', '/api/users/me/settings').send({ fontSize: 'large' });
    expect(res.body.user.passwordHash).toBeUndefined();
  });
});
