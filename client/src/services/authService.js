import { api } from './api.js';

export async function registerRequest(data) {
  const response = await api.post('/auth/register', data);
  return response.data;
}

export async function loginRequest(data) {
  const response = await api.post('/auth/login', data);
  return response.data;
}

export async function getMeRequest() {
  const response = await api.get('/auth/me');
  return response.data;
}
