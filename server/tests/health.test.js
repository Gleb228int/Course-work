import { describe, it, expect } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';

const app = createApp();

describe('Інфраструктура сервера', () => {
  it('GET /api/health відповідає status: ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('невідомий маршрут повертає 404 з повідомленням', async () => {
    const res = await request(app).get('/api/unknown');
    expect(res.status).toBe(404);
    expect(res.body.message).toBeDefined();
  });

  it('підключення до тестової бази MongoDB встановлено', () => {
    expect(mongoose.connection.readyState).toBe(1);
    expect(mongoose.connection.name).toBe('mediahub_test');
  });
});
