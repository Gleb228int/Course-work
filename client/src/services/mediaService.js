import { api } from './api.js';

export async function fetchMediaList(filters = {}) {
  const response = await api.get('/media', { params: filters });
  return response.data.items;
}

export async function fetchMediaStats() {
  const response = await api.get('/media/stats');
  return response.data.stats;
}

export async function fetchMediaItem(id) {
  const response = await api.get(`/media/${id}`);
  return response.data.item;
}

export async function createMediaItem(data) {
  const response = await api.post('/media', data);
  return response.data.item;
}

export async function updateMediaItem(id, data) {
  const response = await api.put(`/media/${id}`, data);
  return response.data.item;
}

export async function patchMediaItem(id, changes) {
  const response = await api.patch(`/media/${id}`, changes);
  return response.data.item;
}

/** Нове значення прогресу і статус обчислює сервер, клієнт надсилає лише delta. */
export async function changeMediaProgress(id, delta) {
  const response = await api.post(`/media/${id}/progress`, { delta });
  return response.data.item;
}

export async function linkMediaItems(id, targetId) {
  const response = await api.post(`/media/${id}/links`, { targetId });
  return response.data.item;
}

export async function unlinkMediaItems(id, targetId) {
  const response = await api.delete(`/media/${id}/links/${targetId}`);
  return response.data.item;
}

export async function deleteMediaItem(id) {
  await api.delete(`/media/${id}`);
}

/** Файл надсилається як multipart/form-data у полі "image". */
export async function uploadPoster(file) {
  const formData = new FormData();
  formData.append('image', file);
  const response = await api.post('/media/poster', formData);
  return response.data.url;
}
