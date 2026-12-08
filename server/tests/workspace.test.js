import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { MediaItem } from '../src/models/MediaItem.js';
import { JournalNote } from '../src/models/JournalNote.js';
import { createUserAndToken } from './helpers.js';

const app = createApp();
let token;

function asUser(method, url, userToken = token) {
  return request(app)[method](url).set('Authorization', `Bearer ${userToken}`);
}

async function addItem(data, userToken = token) {
  const res = await asUser('post', '/api/media', userToken).send({ category: 'series', ...data });
  return res.body.item;
}

beforeEach(async () => {
  ({ token } = await createUserAndToken(app, 'alex'));
});

describe('PATCH /api/media/:id – швидкі зміни', () => {
  it('змінює оцінку і не чіпає інші поля', async () => {
    const item = await addItem({ title: 'Shōgun', description: 'Japan', rating: 5 });
    const res = await asUser('patch', `/api/media/${item.id}`).send({ rating: 9 });

    expect(res.status).toBe(200);
    expect(res.body.item).toMatchObject({ rating: 9, title: 'Shōgun', description: 'Japan' });
  });

  it('знімає оцінку (null)', async () => {
    const item = await addItem({ title: 'A', rating: 5 });
    const res = await asUser('patch', `/api/media/${item.id}`).send({ rating: null });
    expect(res.body.item.rating).toBeNull();
  });

  it('статус «Завершено» заповнює прогрес (правила сервера)', async () => {
    const item = await addItem({ title: 'A', status: 'in_progress', progress: { current: 3, total: 10 } });
    const res = await asUser('patch', `/api/media/${item.id}`).send({ status: 'completed' });
    expect(res.body.item.progress).toMatchObject({ current: 10, percent: 100 });
  });

  it('невірні значення – 400; інші поля з тіла ігноруються', async () => {
    const item = await addItem({ title: 'A' });
    const bad = await asUser('patch', `/api/media/${item.id}`).send({ rating: 42, status: 'lost' });
    expect(bad.status).toBe(400);
    expect(bad.body.errors).toMatchObject({ rating: 'rating_invalid', status: 'status_invalid' });

    const res = await asUser('patch', `/api/media/${item.id}`).send({ title: 'Hacked', rating: 7 });
    expect(res.body.item.title).toBe('A');
  });
});

describe('POST /api/media/:id/progress – кнопки ±1', () => {
  it('+1 збільшує прогрес і перераховує відсоток; «В черзі» стає «У процесі»', async () => {
    const item = await addItem({ title: 'A', progress: { current: 0, total: 4 } });
    const res = await asUser('post', `/api/media/${item.id}/progress`).send({ delta: 1 });

    expect(res.body.item.progress).toMatchObject({ current: 1, percent: 25, remaining: 3 });
    expect(res.body.item.status).toBe('in_progress');
  });

  it('останній +1 завершує запис; далі кінця прогрес не зростає', async () => {
    const item = await addItem({ title: 'A', status: 'in_progress', progress: { current: 3, total: 4 } });
    const done = await asUser('post', `/api/media/${item.id}/progress`).send({ delta: 1 });
    expect(done.body.item).toMatchObject({ status: 'completed', progress: { current: 4 } });

    const again = await asUser('post', `/api/media/${item.id}/progress`).send({ delta: 1 });
    expect(again.body.item.progress.current).toBe(4);
  });

  it('−1 не опускається нижче нуля; −1 у завершеного повертає «У процесі»', async () => {
    const zero = await addItem({ title: 'Z', progress: { current: 0, total: 4 } });
    const res = await asUser('post', `/api/media/${zero.id}/progress`).send({ delta: -1 });
    expect(res.body.item.progress.current).toBe(0);

    const finished = await addItem({ title: 'F', status: 'completed', progress: { current: 4, total: 4 } });
    const back = await asUser('post', `/api/media/${finished.id}/progress`).send({ delta: -1 });
    expect(back.body.item).toMatchObject({ status: 'in_progress', progress: { current: 3 } });
  });

  it('без відомого обсягу прогрес зростає без обмеження', async () => {
    const item = await addItem({ title: 'Game', category: 'games', progress: { current: 10, total: null } });
    const res = await asUser('post', `/api/media/${item.id}/progress`).send({ delta: 1 });
    expect(res.body.item.progress).toMatchObject({ current: 11, percent: null });
  });

  it('некоректний delta – 400', async () => {
    const item = await addItem({ title: 'A' });
    for (const delta of [0, 1.5, '1', 5000, undefined]) {
      const res = await asUser('post', `/api/media/${item.id}/progress`).send({ delta });
      expect(res.status).toBe(400);
      expect(res.body.code).toBe('delta_invalid');
    }
  });
});

describe('Зв’язки між записами', () => {
  let shogun;
  let book;

  beforeEach(async () => {
    shogun = await addItem({ title: 'Shōgun' });
    book = await addItem({ title: 'Shōgun (novel)', category: 'books' });
  });

  it('зв’язок двосторонній; у відповіді – короткі картки пов’язаних записів', async () => {
    const res = await asUser('post', `/api/media/${shogun.id}/links`).send({ targetId: book.id });

    expect(res.status).toBe(200);
    expect(res.body.item.relatedItems).toEqual([
      { id: book.id, title: 'Shōgun (novel)', category: 'books', status: 'planned', posterUrl: '' },
    ]);
    const other = await asUser('get', `/api/media/${book.id}`);
    expect(other.body.item.relatedItems.map((r) => r.id)).toEqual([shogun.id]);
  });

  it('повторне зв’язування не створює дубліката', async () => {
    await asUser('post', `/api/media/${shogun.id}/links`).send({ targetId: book.id });
    const res = await asUser('post', `/api/media/${book.id}/links`).send({ targetId: shogun.id });
    expect(res.body.item.relatedItems).toHaveLength(1);
  });

  it('видалення зв’язку прибирає його з обох боків', async () => {
    await asUser('post', `/api/media/${shogun.id}/links`).send({ targetId: book.id });
    const res = await asUser('delete', `/api/media/${book.id}/links/${shogun.id}`);

    expect(res.body.item.relatedItems).toEqual([]);
    const other = await asUser('get', `/api/media/${shogun.id}`);
    expect(other.body.item.relatedItems).toEqual([]);
  });

  it('не можна зв’язати запис із самим собою (400) і з чужим записом (404)', async () => {
    const self = await asUser('post', `/api/media/${shogun.id}/links`).send({ targetId: shogun.id });
    expect(self.body.code).toBe('link_self');

    const { token: bobToken } = await createUserAndToken(app, 'bob');
    const bobItem = await addItem({ title: 'Bob item' }, bobToken);
    const foreign = await asUser('post', `/api/media/${shogun.id}/links`).send({ targetId: bobItem.id });
    expect(foreign.status).toBe(404);
    expect((await MediaItem.findById(bobItem.id)).relatedItems).toHaveLength(0);
  });

  it('повне збереження форми (PUT) не стирає зв’язки', async () => {
    await asUser('post', `/api/media/${shogun.id}/links`).send({ targetId: book.id });
    const res = await asUser('put', `/api/media/${shogun.id}`).send({ title: 'Shōgun 2024', category: 'series' });
    expect(res.body.item.relatedItems).toHaveLength(1);
  });

  it('у загальному списку зв’язки приходять як id', async () => {
    await asUser('post', `/api/media/${shogun.id}/links`).send({ targetId: book.id });
    const res = await asUser('get', '/api/media');
    const listed = res.body.items.find((i) => i.id === shogun.id);
    expect(listed.relatedItems).toEqual([book.id]);
  });
});

describe('Щоденник нотаток', () => {
  let item;

  beforeEach(async () => {
    item = await addItem({ title: 'Shōgun' });
  });

  it('створення, список (нові зверху), зміна, видалення', async () => {
    const first = await asUser('post', '/api/notes').send({ mediaId: item.id, text: '  Strong opening.  ' });
    expect(first.status).toBe(201);
    expect(first.body.note).toMatchObject({ text: 'Strong opening.', mediaId: item.id });
    expect(first.body.note.createdAt).toBeDefined();

    await asUser('post', '/api/notes').send({ mediaId: item.id, text: 'Episode 4 was great.' });
    const list = await asUser('get', `/api/notes?mediaId=${item.id}`);
    expect(list.body.notes.map((n) => n.text)).toEqual(['Episode 4 was great.', 'Strong opening.']);

    const updated = await asUser('put', `/api/notes/${first.body.note.id}`).send({ text: 'Edited' });
    expect(updated.body.note.text).toBe('Edited');

    expect((await asUser('delete', `/api/notes/${first.body.note.id}`)).status).toBe(204);
    expect(await JournalNote.countDocuments()).toBe(1);
  });

  it('порожній і задовгий текст – 400', async () => {
    const empty = await asUser('post', '/api/notes').send({ mediaId: item.id, text: '   ' });
    expect(empty.body.code).toBe('note_required');
    const long = await asUser('post', '/api/notes').send({ mediaId: item.id, text: 'x'.repeat(5001) });
    expect(long.body.code).toBe('note_too_long');
  });

  it('нова нотатка піднімає запис у «Продовжити» (оновлює updatedAt)', async () => {
    const other = await addItem({ title: 'Other', status: 'in_progress' });
    await asUser('patch', `/api/media/${item.id}`).send({ status: 'in_progress' });
    await asUser('patch', `/api/media/${other.id}`).send({ rating: 5 });

    await asUser('post', '/api/notes').send({ mediaId: item.id, text: 'New thought' });
    const res = await asUser('get', '/api/media?status=in_progress&sort=updated&limit=1');
    expect(res.body.items[0].title).toBe('Shōgun');
  });

  it('чужі нотатки недоступні; до чужого запису нотатку не додати', async () => {
    const note = await asUser('post', '/api/notes').send({ mediaId: item.id, text: 'Private' });
    const { token: bobToken } = await createUserAndToken(app, 'bob');

    expect((await asUser('get', `/api/notes?mediaId=${item.id}`, bobToken)).status).toBe(404);
    expect((await asUser('post', '/api/notes', bobToken).send({ mediaId: item.id, text: 'x' })).status).toBe(404);
    expect((await asUser('put', `/api/notes/${note.body.note.id}`, bobToken).send({ text: 'x' })).status).toBe(404);
    expect((await asUser('delete', `/api/notes/${note.body.note.id}`, bobToken)).status).toBe(404);
    expect((await JournalNote.findById(note.body.note.id)).text).toBe('Private');
  });
});

describe('Видалення запису – без «сиріт»', () => {
  it('видаляє нотатки запису і посилання на нього в інших записах', async () => {
    const a = await addItem({ title: 'A' });
    const b = await addItem({ title: 'B' });
    await asUser('post', `/api/media/${a.id}/links`).send({ targetId: b.id });
    await asUser('post', '/api/notes').send({ mediaId: a.id, text: 'note' });

    await asUser('delete', `/api/media/${a.id}`);

    expect(await JournalNote.countDocuments({ mediaId: a.id })).toBe(0);
    const bAfter = await asUser('get', `/api/media/${b.id}`);
    expect(bAfter.body.item.relatedItems).toEqual([]);
  });
});
