import axios from 'axios';
import { readStorage, STORAGE_KEYS } from '../utils/storage.js';

/** baseURL '/api' – у розробці Vite-проксі перенаправляє запит на сервер Express. */
export const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = readStorage(STORAGE_KEYS.TOKEN);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Обробник 401 встановлює AuthContext: вийти з акаунта і показати екран входу.
let onUnauthorized = null;

export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

// Ловимо 401 на захищених запитах. Вхід/реєстрацію пропускаємо – там 401 означає «невірний пароль», а
// не «сесія закінчилася».
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthForm = url.startsWith('/auth/login') || url.startsWith('/auth/register');
    if (status === 401 && !isAuthForm && onUnauthorized) {
      onUnauthorized();
    }
    return Promise.reject(error);
  },
);

export function getErrorCode(error) {
  if (!error.response) {
    return 'network';
  }
  return error.response.data?.code || 'unknown';
}

export function getFieldErrors(error) {
  return error.response?.data?.errors || {};
}
