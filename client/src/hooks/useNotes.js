import toast from 'react-hot-toast';
import { useSettings } from '../context/SettingsContext.jsx';
import { useServerData } from './useMediaData.js';
import { fetchNotes, createNote, updateNote, deleteNote } from '../services/noteService.js';
import { getErrorCode } from '../services/api.js';
import { translateError } from '../i18n/translateError.js';

/**
 * Після успішної дії список змінюється на місці, без повторного завантаження. Дії повертають
 * true/false – форма вирішує, чи очищати поле.
 */
export function useNotes(mediaId) {
  const { t } = useSettings();
  const { data: notes, setData: setNotes, isLoading, errorCode, reload } = useServerData(
    () => fetchNotes(mediaId),
    [],
    mediaId,
  );

  function fail(error) {
    toast.error(translateError(t, getErrorCode(error)));
    return false;
  }

  async function addNote(text) {
    try {
      const note = await createNote(mediaId, text);
      setNotes((previous) => [note, ...previous]);
      toast.success(t('journal.added'));
      return true;
    } catch (error) {
      return fail(error);
    }
  }

  async function editNote(noteId, text) {
    try {
      const updated = await updateNote(noteId, text);
      setNotes((previous) => previous.map((note) => (note.id === noteId ? updated : note)));
      toast.success(t('journal.updated'));
      return true;
    } catch (error) {
      return fail(error);
    }
  }

  async function removeNote(noteId) {
    try {
      await deleteNote(noteId);
      setNotes((previous) => previous.filter((note) => note.id !== noteId));
      toast.success(t('journal.deleted'));
      return true;
    } catch (error) {
      return fail(error);
    }
  }

  return { notes, isLoading, errorCode, reload, addNote, editNote, removeNote };
}
