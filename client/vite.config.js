import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// E2E-тести підміняють адресу API на окремий тестовий сервер через змінну API_URL.
const API_URL = process.env.API_URL || 'http://localhost:5000';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Проксі: запити на /api і /uploads Vite перенаправляє на сервер Express.
    proxy: {
      '/api': API_URL,
      '/uploads': API_URL,
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.js'],
    include: ['tests/**/*.test.{js,jsx}'],
  },
});
