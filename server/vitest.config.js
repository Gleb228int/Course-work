import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    // Усі тестові файли працюють з однією тестовою БД, тому запускаємо їх по черзі
    fileParallelism: false,
    setupFiles: ['./tests/setup.js'],
  },
});
