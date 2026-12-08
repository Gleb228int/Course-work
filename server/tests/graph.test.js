import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { buildGraph } from '../src/utils/graph.js';
import { createUserAndToken } from './helpers.js';

const app = createApp();

function rawItem(id, category, relatedItems = [], extra = {}) {
  return {
    _id: id,
    title: `Item ${id}`,
    category,
    status: 'planned',
    rating: null,
    posterUrl: '',
    progress: { current: 1, total: 4, unit: 'episodes' },
    relatedItems,
    ...extra,
  };
}

describe('buildGraph (функція)', () => {
  it('порожня бібліотека – порожній граф', () => {
    expect(buildGraph([])).toEqual({ nodes: [], links: [], stats: { items: 0, related: 0 } });
  });

  it('створює вузли лише непорожніх категорій і ребра «категорія → запис»', () => {
    const graph = buildGraph([rawItem('a', 'games'), rawItem('b', 'games'), rawItem('c', 'books')]);

    const categoryNodes = graph.nodes.filter((node) => node.type === 'category');
    expect(categoryNodes).toEqual([
      { id: 'category:games', type: 'category', category: 'games', count: 2 },
      { id: 'category:books', type: 'category', category: 'books', count: 1 },
    ]);
    expect(graph.links).toContainEqual({ source: 'category:games', target: 'a', type: 'category' });
    expect(graph.links.filter((link) => link.type === 'category')).toHaveLength(3);
  });

  it('вузол запису містить дані для панелі і відсоток від сервера', () => {
    const graph = buildGraph([rawItem('a', 'series', [], { rating: 9, status: 'in_progress' })]);
    const node = graph.nodes.find((n) => n.id === 'a');
    expect(node).toEqual({
      id: 'a', type: 'item', title: 'Item a', category: 'series', status: 'in_progress', rating: 9, posterUrl: '',
      progress: { current: 1, total: 4, unit: 'episodes', percent: 25 },
      relatedIds: [],
    });
  });

  it('двосторонній зв’язок дає ОДНЕ ребро; висячі посилання пропускаються', () => {
    const graph = buildGraph([
      rawItem('a', 'games', ['b', 'deleted']),
      rawItem('b', 'books', ['a']),
    ]);
    const related = graph.links.filter((link) => link.type === 'related');
    expect(related).toEqual([{ source: 'a', target: 'b', type: 'related' }]);
    expect(graph.stats).toEqual({ items: 2, related: 1 });
  });
});

describe('GET /api/graph', () => {
  it('будує граф із записів користувача з його зв’язками', async () => {
    const { token } = await createUserAndToken(app, 'alex');
    const auth = { Authorization: `Bearer ${token}` };
    const a = (await request(app).post('/api/media').set(auth).send({ title: 'Shōgun', category: 'series' })).body.item;
    const b = (await request(app).post('/api/media').set(auth).send({ title: 'Novel', category: 'books' })).body.item;
    await request(app).post(`/api/media/${a.id}/links`).set(auth).send({ targetId: b.id });

    const res = await request(app).get('/api/graph').set(auth);

    expect(res.status).toBe(200);
    expect(res.body.nodes.map((node) => node.id)).toEqual(['category:series', 'category:books', a.id, b.id]);
    expect(res.body.links).toContainEqual({ source: a.id, target: b.id, type: 'related' });
    expect(res.body.stats).toEqual({ items: 2, related: 1 });
  });

  it('містить лише записи поточного користувача', async () => {
    const { token: alexToken } = await createUserAndToken(app, 'alex');
    const { token: bobToken } = await createUserAndToken(app, 'bob');
    await request(app).post('/api/media').set('Authorization', `Bearer ${bobToken}`).send({ title: 'Bob game', category: 'games' });

    const res = await request(app).get('/api/graph').set('Authorization', `Bearer ${alexToken}`);
    expect(res.body.nodes).toEqual([]);
  });

  it('без токена – 401', async () => {
    expect((await request(app).get('/api/graph')).status).toBe(401);
  });

  it('id записів у відповіді – рядки (не ObjectId)', async () => {
    const { token } = await createUserAndToken(app, 'alex');
    await request(app).post('/api/media').set('Authorization', `Bearer ${token}`).send({ title: 'X', category: 'games' });
    const res = await request(app).get('/api/graph').set('Authorization', `Bearer ${token}`);
    const itemNode = res.body.nodes.find((node) => node.type === 'item');
    expect(mongoose.isValidObjectId(itemNode.id)).toBe(true);
    expect(typeof itemNode.id).toBe('string');
  });
});
