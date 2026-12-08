import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { MediaItem } from '../src/models/MediaItem.js';
import { createUserAndToken } from './helpers.js';

const app = createApp();
let token;

function asUser(method, url, userToken = token) {
  return request(app)[method](url).set('Authorization', `Bearer ${userToken}`);
}

function addItem(title, category, status, userToken = token) {
  return asUser('post', '/api/media', userToken).send({ title, category, status });
}

beforeEach(async () => {
  ({ token } = await createUserAndToken(app, 'alex'));
});

describe('GET /api/media/stats', () => {
  it('порожня бібліотека – усі лічильники нульові, є всі ключі', async () => {
    const res = await asUser('get', '/api/media/stats');

    expect(res.status).toBe(200);
    expect(res.body.stats).toEqual({
      total: 0,
      addedThisMonth: 0,
      byStatus: { planned: 0, in_progress: 0, completed: 0, dropped: 0 },
      byCategory: { games: 0, movies: 0, series: 0, books: 0 },
      percentInProgress: 0,
      percentCompleted: 0,
    });
  });

  it('рахує записи за статусами і категоріями, відсотки', async () => {
    await addItem('A', 'games', 'in_progress');
    await addItem('B', 'games', 'completed');
    await addItem('C', 'books', 'completed');
    await addItem('D', 'movies', 'planned');

    const { stats } = (await asUser('get', '/api/media/stats')).body;

    expect(stats.total).toBe(4);
    expect(stats.addedThisMonth).toBe(4);
    expect(stats.byStatus).toEqual({ planned: 1, in_progress: 1, completed: 2, dropped: 0 });
    expect(stats.byCategory).toEqual({ games: 2, movies: 1, series: 0, books: 1 });
    expect(stats.percentInProgress).toBe(25);
    expect(stats.percentCompleted).toBe(50);
  });

  it('«додано цього місяця» не враховує старі записи', async () => {
    const created = await addItem('Old', 'games', 'planned');
    // Через API дату створення не змінити – міняємо напряму в БД
    await MediaItem.collection.updateOne(
      { title: created.body.item.title },
      { $set: { createdAt: new Date('2020-01-15') } },
    );
    await addItem('New', 'games', 'planned');

    const { stats } = (await asUser('get', '/api/media/stats')).body;
    expect(stats.total).toBe(2);
    expect(stats.addedThisMonth).toBe(1);
  });

  it('враховує лише записи поточного користувача', async () => {
    const { token: bobToken } = await createUserAndToken(app, 'bob');
    await addItem('Bob game', 'games', 'completed', bobToken);
    await addItem('Alex book', 'books', 'planned');

    const { stats } = (await asUser('get', '/api/media/stats')).body;
    expect(stats.total).toBe(1);
    expect(stats.byCategory.games).toBe(0);
  });

  it('без токена – 401', async () => {
    expect((await request(app).get('/api/media/stats')).status).toBe(401);
  });
});

describe('GET /api/media?limit=', () => {
  beforeEach(async () => {
    for (const title of ['A', 'B', 'C', 'D', 'E']) {
      await addItem(title, 'games', 'in_progress');
    }
  });

  it('повертає не більше limit записів (найновіші)', async () => {
    const res = await asUser('get', '/api/media?limit=3');
    expect(res.body.items.map((item) => item.title)).toEqual(['E', 'D', 'C']);
  });

  it('некоректний limit ігнорується – повертаються всі записи', async () => {
    for (const bad of ['0', '-1', 'abc', '1000', '2.5']) {
      const res = await asUser('get', `/api/media?limit=${bad}`);
      expect(res.body.items).toHaveLength(5);
    }
  });

  it('сортування updated: нещодавно змінений запис – перший', async () => {
    const list = await asUser('get', '/api/media?sort=title');
    const first = list.body.items[0];
    await asUser('put', `/api/media/${first.id}`).send({ title: 'A', category: 'games', status: 'in_progress', progress: { current: 1 } });

    const res = await asUser('get', '/api/media?status=in_progress&sort=updated&limit=1');
    expect(res.body.items[0].title).toBe('A');
  });
});
