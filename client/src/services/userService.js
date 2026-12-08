import { api } from './api.js';

export async function updateProfileRequest(data) {
  const response = await api.put('/users/me/profile', data);
  return response.data;
}

export async function changePasswordRequest(data) {
  const response = await api.put('/users/me/password', data);
  return response.data;
}

export async function updateSettingsRequest(changes) {
  const response = await api.patch('/users/me/settings', changes);
  return response.data.user;
}

export async function uploadAvatarRequest(file) {
  const formData = new FormData();
  formData.append('image', file);
  const response = await api.post('/users/me/avatar', formData);
  return response.data.user;
}

export async function removeAvatarRequest() {
  const response = await api.delete('/users/me/avatar');
  return response.data.user;
}
