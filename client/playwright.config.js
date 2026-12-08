import { defineConfig } from '@playwright/test';
import os from 'os';
import path from 'path';

/**
 * Окреме оточення для E2E: сервер на порту 5001 з базою mediahub_e2e (очищується перед прогоном),
 * клієнт на порту 5174.
 */
const E2E_SERVER_PORT = 5001;
const E2E_CLIENT_PORT = 5174;

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  workers: 1, // тести йдуть по черзі: вони використовують одну базу
  use: {
    baseURL: `http://localhost:${E2E_CLIENT_PORT}`,
    headless: true,
    locale: 'uk-UA',
  },
  webServer: [
    {
      command: 'node scripts/resetDb.js && node src/server.js',
      cwd: '../server',
      url: `http://localhost:${E2E_SERVER_PORT}/api/health`,
      reuseExistingServer: false,
      env: {
        PORT: String(E2E_SERVER_PORT),
        MONGO_URI: 'mongodb://127.0.0.1:27017/mediahub_e2e',
        UPLOADS_DIR: path.join(os.tmpdir(), 'mediahub-e2e-uploads'),
        CLIENT_URL: `http://localhost:${E2E_CLIENT_PORT}`,
      },
    },
    {
      command: `npx vite --port ${E2E_CLIENT_PORT} --strictPort`,
      url: `http://localhost:${E2E_CLIENT_PORT}`,
      reuseExistingServer: false,
      env: { API_URL: `http://localhost:${E2E_SERVER_PORT}` },
    },
  ],
});
