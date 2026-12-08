import { describe, it, expect } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';

const app = createApp();

const validUser = {
  email: 'alex@example.com',
  username: 'Alex',
  password: 'Secret123',
  confirmPassword: 'Secret123',
};

function registerUser(data = validUser) {
  return request(app).post('/api/auth/register').send(data);
}

describe('POST /api/auth/register', () => {
  it('створює користувача і повертає токен без хешу пароля', async () => {
    const res = await registerUser();

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTypeOf('string');
    expect(res.body.user).toMatchObject({ email: 'alex@example.com', username: 'Alex' });
    expect(res.body.user.id).toBeDefined();
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('зберігає в БД bcrypt-хеш, а не пароль', async () => {
    await registerUser();
    const user = await User.findOne({ email: 'alex@example.com' });

    expect(user.passwordHash).not.toBe('Secret123');
    expect(user.passwordHash).toMatch(/^\$2[aby]\$10\$/);
  });

  it('приводить e-mail до нижнього регістру', async () => {
    const res = await registerUser({ ...validUser, email: 'ALEX@Example.COM' });
    expect(res.body.user.email).toBe('alex@example.com');
  });

  it('повертає 400 і помилки полів за некоректних даних', async () => {
    const res = await registerUser({ email: 'bad', username: 'A', password: 'weak', confirmPassword: 'other' });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('validation_error');
    expect(res.body.errors).toMatchObject({
      email: 'email_invalid',
      username: 'username_too_short',
      password: 'password_too_short',
      confirmPassword: 'passwords_mismatch',
    });
    expect(await User.countDocuments()).toBe(0);
  });

  it('повертає 409, якщо e-mail уже зайнятий (у будь-якому регістрі)', async () => {
    await registerUser();
    const res = await registerUser({ ...validUser, email: 'Alex@example.com', username: 'Other' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('email_taken');
  });

  it('повертає 409, якщо ім’я користувача вже зайняте', async () => {
    await registerUser();
    const res = await registerUser({ ...validUser, email: 'other@example.com' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('username_taken');
  });

  it('повертає 400 на некоректний JSON', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send('{ broken json');

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('invalid_json');
  });
});

describe('POST /api/auth/login', () => {
  it('видає токен за правильних даних', async () => {
    await registerUser();
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alex@example.com', password: 'Secret123' });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeTypeOf('string');
    expect(res.body.user.username).toBe('Alex');
  });

  it('відповідає однаково на невірний пароль і неіснуючий e-mail', async () => {
    await registerUser();
    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alex@example.com', password: 'Wrong1234' });
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'Secret123' });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body).toEqual(unknownEmail.body);
  });

  it('повертає 400, якщо поля не заповнені', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual({ email: 'email_required', password: 'password_required' });
  });
});

describe('GET /api/auth/me', () => {
  it('повертає поточного користувача за дійсним токеном', async () => {
    const { body } = await registerUser();
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${body.token}`);

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('alex@example.com');
  });

  it('повертає 401 без токена', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('auth_required');
  });

  it('повертає 401 для підробленого токена (підписаний іншим ключем)', async () => {
    const { body } = await registerUser();
    const fakeToken = jwt.sign({ id: body.user.id }, 'hacker_secret');
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${fakeToken}`);

    expect(res.status).toBe(401);
    expect(res.body.code).toBe('token_invalid');
  });

  it('повертає 401 для простроченого токена', async () => {
    const { body } = await registerUser();
    const expiredToken = jwt.sign({ id: body.user.id }, process.env.JWT_SECRET, { expiresIn: -10 });
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${expiredToken}`);

    expect(res.status).toBe(401);
  });

  it('повертає 401, якщо користувача з токена видалено', async () => {
    const { body } = await registerUser();
    await User.deleteMany({});
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${body.token}`);

    expect(res.status).toBe(401);
  });
});
