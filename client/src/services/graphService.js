import { api } from './api.js';

export async function fetchGraph() {
  const response = await api.get('/graph');
  return response.data;
}
