import { api } from './api.js';

export async function fetchNotes(mediaId) {
  const response = await api.get('/notes', { params: { mediaId } });
  return response.data.notes;
}

export async function createNote(mediaId, text) {
  const response = await api.post('/notes', { mediaId, text });
  return response.data.note;
}

export async function updateNote(noteId, text) {
  const response = await api.put(`/notes/${noteId}`, { text });
  return response.data.note;
}

export async function deleteNote(noteId) {
  await api.delete(`/notes/${noteId}`);
}
