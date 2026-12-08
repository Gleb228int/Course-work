import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { LOGIN_RATE_LIMIT } from '../src/utils/constants.js';

// Окремий файл: лічильник спроб зберігається в пам’яті модуля і не повинен заважати іншим тестам входу
const app = createApp();

describe('Захист від перебору паролів', () => {
  it(`після ${LOGIN_RATE_LIMIT.MAX_ATTEMPTS} невдалих спроб вхід блокується (429)`, async () => {
    const wrongLogin = { email: 'victim@example.com', password: 'Guess12345' };

    for (let i = 0; i < LOGIN_RATE_LIMIT.MAX_ATTEMPTS; i++) {
      const res = await request(app).post('/api/auth/login').send(wrongLogin);
      expect(res.status).toBe(401);
    }

    const blocked = await request(app).post('/api/auth/login').send(wrongLogin);
    expect(blocked.status).toBe(429);
    expect(blocked.body.code).toBe('too_many_attempts');
  });
});
