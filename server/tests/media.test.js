import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import fs from 'fs';
import path from 'path';
import { createApp } from '../src/app.js';
import { MediaItem } from '../src/models/MediaItem.js';
import { UPLOADS_ROOT } from '../src/config/paths.js';
import { createUserAndToken, TINY_PNG } from './helpers.js';

const app = createApp();

const shogun = {
  title: 'Shōgun',
  category: 'series',
  status: 'in_progress',
  rating: 9,
  creator: 'FX',
  year: 2024,
  season: 1,
  genres: ['Drama', 'History'],
  description: 'Feudal Japan.',
  progress: { current: 4, total: 12, unit: 'episodes' },
};

let token;

beforeEach(async () => {
  ({ token } = await createUserAndToken(app, 'alex'));
});

function asUser(method, url, userToken = token) {
  return request(app)[method](url).set('Authorization', `Bearer ${userToken}`);
}

describe('Створення і читання записів', () => {
  it('POST /api/media створює запис із відсотком прогресу, порахованим на сервері', async () => {
    const res = await asUser('post', '/api/media').send(shogun);

    expect(res.status).toBe(201);
    expect(res.body.item).toMatchObject({ title: 'Shōgun', category: 'series', rating: 9, season: 1 });
    expect(res.body.item.progress).toEqual({ current: 4, total: 12, unit: 'episodes', percent: 33, remaining: 8 });
    expect(res.body.item.id).toBeDefined();
  });

  it('підставляє одиницю прогресу за категорією і статус за замовчуванням', async () => {
    const res = await asUser('post', '/api/media').send({ title: 'Dune', category: 'books' });

    expect(res.body.item.status).toBe('planned');
    expect(res.body.item.progress.unit).toBe('pages');
    expect(res.body.item.rating).toBeNull();
  });

  it('ігнорує сезон у не-серіалів і зайві поля', async () => {
    const res = await asUser('post', '/api/media').send({ title: 'Hades', category: 'games', season: 3, hacked: true });
    expect(res.body.item.season).toBeNull();
    expect(res.body.item.hacked).toBeUndefined();
  });

  it('повертає 400 з кодами помилок полів', async () => {
    const res = await asUser('post', '/api/media').send({
      title: '',
      category: 'music',
      rating: 11,
      year: 1500,
      progress: { current: 20, total: 10, unit: 'pages' },
    });

    expect(res.status).toBe(400);
    expect(res.body.errors).toMatchObject({
      title: 'title_required',
      category: 'category_invalid',
      rating: 'rating_invalid',
      year: 'year_invalid',
      progress: 'progress_exceeds_total',
    });
  });

  it('застосовує правила статусу: «Завершено» заповнює прогрес', async () => {
    const res = await asUser('post', '/api/media').send({ ...shogun, status: 'completed' });
    expect(res.body.item.progress.current).toBe(12);
    expect(res.body.item.progress.percent).toBe(100);
  });

  it('GET /api/media/:id повертає запис; невірний id -> 404', async () => {
    const created = await asUser('post', '/api/media').send(shogun);

    const found = await asUser('get', `/api/media/${created.body.item.id}`);
    expect(found.status).toBe(200);
    expect(found.body.item.title).toBe('Shōgun');

    const badId = await asUser('get', '/api/media/not-an-id');
    expect(badId.status).toBe(404);
    expect(badId.body.code).toBe('media_not_found');
  });

  it('без токена доступ заборонено (401)', async () => {
    const res = await request(app).get('/api/media');
    expect(res.status).toBe(401);
  });
});

describe('Список: фільтри, пошук, сортування', () => {
  beforeEach(async () => {
    await asUser('post', '/api/media').send({ title: 'The Witcher 3', category: 'games', status: 'completed', rating: 10 });
    await asUser('post', '/api/media').send({ title: 'Dune: Part Two', category: 'movies', status: 'in_progress', rating: 8 });
    await asUser('post', '/api/media').send({ title: 'Witcher (books)', category: 'books', status: 'planned' });
  });

  it('повертає всі свої записи, нові зверху', async () => {
    const res = await asUser('get', '/api/media');
    expect(res.body.items.map((i) => i.title)).toEqual(['Witcher (books)', 'Dune: Part Two', 'The Witcher 3']);
  });

  it('фільтрує за категорією і статусом', async () => {
    const byCategory = await asUser('get', '/api/media?category=games');
    expect(byCategory.body.items).toHaveLength(1);

    const byStatus = await asUser('get', '/api/media?status=in_progress');
    expect(byStatus.body.items[0].title).toBe('Dune: Part Two');
  });

  it('шукає за частиною назви без урахування регістру; спецсимволи не ламають пошук', async () => {
    const res = await asUser('get', '/api/media?search=WITCHER');
    expect(res.body.items).toHaveLength(2);

    const special = await asUser('get', `/api/media?search=${encodeURIComponent('(books')}`);
    expect(special.status).toBe(200);
    expect(special.body.items).toHaveLength(1);
  });

  it('сортує за оцінкою', async () => {
    const res = await asUser('get', '/api/media?sort=rating');
    expect(res.body.items[0].title).toBe('The Witcher 3');
  });
});

describe('Зміна і видалення', () => {
  it('PUT /api/media/:id оновлює запис і перераховує прогрес', async () => {
    const created = await asUser('post', '/api/media').send(shogun);
    const res = await asUser('put', `/api/media/${created.body.item.id}`).send({
      ...shogun,
      title: 'Shōgun (2024)',
      progress: { current: 12, total: 12, unit: 'episodes' },
    });

    expect(res.status).toBe(200);
    expect(res.body.item.title).toBe('Shōgun (2024)');
    expect(res.body.item.status).toBe('completed');
  });

  it('DELETE /api/media/:id видаляє запис (204), повторне видалення -> 404', async () => {
    const created = await asUser('post', '/api/media').send(shogun);
    const id = created.body.item.id;

    expect((await asUser('delete', `/api/media/${id}`)).status).toBe(204);
    expect(await MediaItem.countDocuments()).toBe(0);
    expect((await asUser('delete', `/api/media/${id}`)).status).toBe(404);
  });
});

describe('Ізоляція даних користувачів', () => {
  let alexItemId;
  let bobToken;

  beforeEach(async () => {
    const created = await asUser('post', '/api/media').send(shogun);
    alexItemId = created.body.item.id;
    ({ token: bobToken } = await createUserAndToken(app, 'bob'));
  });

  it('чужі записи не потрапляють до списку', async () => {
    const res = await asUser('get', '/api/media', bobToken);
    expect(res.body.items).toEqual([]);
  });

  it('чужий запис не можна прочитати, змінити чи видалити (404)', async () => {
    expect((await asUser('get', `/api/media/${alexItemId}`, bobToken)).status).toBe(404);
    expect((await asUser('put', `/api/media/${alexItemId}`, bobToken).send(shogun)).status).toBe(404);
    expect((await asUser('delete', `/api/media/${alexItemId}`, bobToken)).status).toBe(404);

    const stillThere = await MediaItem.findById(alexItemId);
    expect(stillThere.title).toBe('Shōgun');
  });

  it('не можна створити запис від імені іншого користувача, підставивши userId', async () => {
    const alexItem = await MediaItem.findById(alexItemId);
    const res = await asUser('post', '/api/media', bobToken).send({ ...shogun, userId: alexItem.userId.toString() });

    expect(res.body.item.userId).not.toBe(alexItem.userId.toString());
    const alexList = await asUser('get', '/api/media');
    expect(alexList.body.items).toHaveLength(1);
  });
});

describe('Завантаження постерів', () => {
  const fileOnDisk = (url) => path.join(UPLOADS_ROOT, url.replace('/uploads/', ''));

  it('приймає PNG і повертає адресу; файл доступний за цією адресою', async () => {
    const res = await asUser('post', '/api/media/poster').attach('image', TINY_PNG, { filename: 'cover.png', contentType: 'image/png' });

    expect(res.status).toBe(201);
    expect(res.body.url).toMatch(/^\/uploads\/posters\/[0-9a-f]{32}\.png$/);
    expect(fs.existsSync(fileOnDisk(res.body.url))).toBe(true);

    const download = await request(app).get(res.body.url);
    expect(download.status).toBe(200);
    expect(download.headers['content-type']).toBe('image/png');
  });

  it('відхиляє файли, що не є зображеннями, і порожній запит', async () => {
    const wrongType = await asUser('post', '/api/media/poster').attach('image', Buffer.from('hello'), { filename: 'a.txt', contentType: 'text/plain' });
    expect(wrongType.status).toBe(400);
    expect(wrongType.body.code).toBe('file_type_invalid');

    const noFile = await asUser('post', '/api/media/poster');
    expect(noFile.body.code).toBe('file_required');
  });

  it('відхиляє файл, більший за 5 МБ', async () => {
    const big = Buffer.alloc(5 * 1024 * 1024 + 1);
    const res = await asUser('post', '/api/media/poster').attach('image', big, { filename: 'big.png', contentType: 'image/png' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('file_too_large');
  });

  it('під час видалення запису видаляється і його завантажений постер', async () => {
    const upload = await asUser('post', '/api/media/poster').attach('image', TINY_PNG, { filename: 'c.png', contentType: 'image/png' });
    const created = await asUser('post', '/api/media').send({ ...shogun, posterUrl: upload.body.url });

    await asUser('delete', `/api/media/${created.body.item.id}`);
    expect(fs.existsSync(fileOnDisk(upload.body.url))).toBe(false);
  });

  it('під час заміни постера старий файл видаляється', async () => {
    const first = await asUser('post', '/api/media/poster').attach('image', TINY_PNG, { filename: '1.png', contentType: 'image/png' });
    const created = await asUser('post', '/api/media').send({ ...shogun, posterUrl: first.body.url });

    await asUser('put', `/api/media/${created.body.item.id}`).send({ ...shogun, posterUrl: 'https://example.com/poster.jpg' });
    expect(fs.existsSync(fileOnDisk(first.body.url))).toBe(false);
  });

  it('відхиляє постер із посиланням неприпустимого вигляду', async () => {
    const res = await asUser('post', '/api/media').send({ ...shogun, posterUrl: 'javascript:alert(1)' });
    expect(res.body.errors.posterUrl).toBe('poster_url_invalid');
  });
});
