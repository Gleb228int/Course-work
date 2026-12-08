import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createApp } from '../src/app.js';

/** Замість справжнього збирання створюємо в тимчасовій теці маленькі index.html і файл в assets. */
const distDir = path.join(os.tmpdir(), 'mediahub-test-dist');

beforeAll(() => {
  fs.mkdirSync(path.join(distDir, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(distDir, 'index.html'), '<!doctype html><div id="root"></div>');
  fs.writeFileSync(path.join(distDir, 'assets', 'index-abc123.js'), 'console.log("app")');
  process.env.SERVE_CLIENT = 'true';
  process.env.CLIENT_DIST_DIR = distDir;
});

afterAll(() => {
  delete process.env.SERVE_CLIENT;
  delete process.env.CLIENT_DIST_DIR;
  fs.rmSync(distDir, { recursive: true, force: true });
});

describe('Production: роздача клієнта', () => {
  it('адреси SPA (/, /graph, /media/123) віддають index.html без кешування', async () => {
    const app = createApp();
    for (const url of ['/', '/graph', '/media/123', '/settings']) {
      const res = await request(app).get(url);
      expect(res.status).toBe(200);
      expect(res.text).toContain('<div id="root">');
      expect(res.headers['cache-control']).toBe('no-cache');
    }
  });

  it('файли збирання кешуються надовго', async () => {
    const res = await request(createApp()).get('/assets/index-abc123.js');
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toContain('max-age=31536000');
  });

  it('API, як і раніше, відповідає JSON, невідома API-адреса – 404 JSON, а не index.html', async () => {
    const app = createApp();
    expect((await request(app).get('/api/health')).body).toEqual({ status: 'ok' });
    const res = await request(app).get('/api/unknown');
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('not_found');
  });

  it('відповіді стискаються (gzip), заголовок X-Powered-By прихований', async () => {
    const big = 'x'.repeat(5000);
    fs.writeFileSync(path.join(distDir, 'assets', 'big.js'), big);
    const res = await request(createApp()).get('/assets/big.js').set('Accept-Encoding', 'gzip');
    expect(res.headers['content-encoding']).toBe('gzip');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});

describe('Режим розробки', () => {
  it('без SERVE_CLIENT сервер не віддає сайт (це робить Vite)', async () => {
    process.env.SERVE_CLIENT = 'false';
    const res = await request(createApp()).get('/graph');
    expect(res.status).toBe(404);
    process.env.SERVE_CLIENT = 'true';
  });
});
