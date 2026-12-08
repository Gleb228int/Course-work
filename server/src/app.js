import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import compression from 'compression';
import path from 'path';
import fs from 'fs';
import authRoutes from './routes/authRoutes.js';
import mediaRoutes from './routes/mediaRoutes.js';
import noteRoutes from './routes/noteRoutes.js';
import graphRoutes from './routes/graphRoutes.js';
import userRoutes from './routes/userRoutes.js';
import { UPLOADS_ROOT, getClientDistDir } from './config/paths.js';

/**
 * Окрема функція без запуску на порту – щоб тести (supertest) надсилали запити без справжнього
 * сервера.
 */
export function createApp() {
  const app = express();

  setupMiddleware(app);
  setupApiRoutes(app);

  if (process.env.SERVE_CLIENT === 'true') {
    serveClient(app);
  }

  app.use((req, res) => {
    res.status(404).json({ code: 'not_found', message: 'Маршрут не знайдено' });
  });

  app.use(errorHandler);
  return app;
}

function setupMiddleware(app) {
  // Не повідомляємо, що сервер на Express (менше підказок для атак)
  app.disable('x-powered-by');

  // На хостингу сервер зазвичай стоїть за проксі (nginx, Render, Railway). Без цього налаштування Express
  // бачив би в усіх відвідувачів IP-адресу проксі, і обмежувач спроб входу блокував би всіх одразу.
  if (process.env.TRUST_PROXY) {
    app.set('trust proxy', Number(process.env.TRUST_PROXY));
  }

  app.use(compression());

  app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));

  app.use(express.json());

  if (process.env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  // Імена файлів випадкові, тому кеш на 7 днів не «застаріває»
  app.use('/uploads', express.static(UPLOADS_ROOT, { maxAge: '7d' }));
}

function setupApiRoutes(app) {
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/media', mediaRoutes);
  app.use('/api/notes', noteRoutes);
  app.use('/api/graph', graphRoutes);
  app.use('/api/users', userRoutes);
}

/**
 * SPA: адреси на кшталт /graph обробляє React Router у браузері, тому на будь-який GET поза API і
 * файлами віддаємо index.html.
 */
function serveClient(app) {
  const distDir = getClientDistDir();
  const indexFile = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexFile)) {
    console.warn(`SERVE_CLIENT=true, але ${indexFile} не знайдено. Спочатку виконайте npm run build.`);
    return;
  }

  app.use('/assets', express.static(path.join(distDir, 'assets'), { maxAge: '1y', immutable: true }));
  app.use(express.static(distDir, { index: false }));

  app.use((req, res, next) => {
    const isApiOrFile = req.path.startsWith('/api/') || req.path.startsWith('/uploads/');
    if (req.method !== 'GET' || isApiOrFile) {
      return next();
    }
    res.set('Cache-Control', 'no-cache');
    res.sendFile(indexFile);
  });
}

/**
 * Спільний обробник помилок (Express розпізнає його за чотирма параметрами): клієнт отримує код і
 * текст, технічні деталі – лише в журнал.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ code: 'invalid_json', message: 'Некоректний JSON у запиті' });
  }

  if (err.code === 11000) {
    return res.status(409).json({ code: 'duplicate', message: 'Такий запис уже існує' });
  }

  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return res.status(400).json({ code: 'validation_error', message: err.message });
  }

  if (err.status) {
    return res.status(err.status).json({ code: err.code, message: err.message });
  }

  console.error(err);
  res.status(500).json({ code: 'server_error', message: 'Внутрішня помилка сервера' });
}
