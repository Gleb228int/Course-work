import { useState } from 'react';
import { useSettings } from '../../context/SettingsContext.jsx';
import { useNotes } from '../../hooks/useNotes.js';
import { formatDateTime } from '../../utils/format.js';
import ConfirmDialog from '../ConfirmDialog.jsx';
import Spinner from '../Spinner.jsx';
import { ErrorState } from '../PageStates.jsx';
import { PencilIcon, TrashIcon } from '../Icons.jsx';

const NOTE_MAX = 5000; // збігається з NOTE_MAX на сервері

function NoteEditor({ initialText = '', submitLabel, onSubmit, onCancel, autoFocus = false }) {
  const { t } = useSettings();
  const [text, setText] = useState(initialText);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const trimmedLength = text.trim().length;
  const canSubmit = trimmedLength > 0 && trimmedLength <= NOTE_MAX && !isSubmitting;

  async function submit() {
    if (!canSubmit) return;
    setIsSubmitting(true);
    const success = await onSubmit(text.trim());
    setIsSubmitting(false);
    // Поле нової нотатки очищаємо лише якщо збереження вдалося – інакше текст не загубиться
    if (success && !onCancel) setText('');
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      submit();
    }
  }

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white focus-within:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900">
      <textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={t('journal.placeholder')}
        aria-label={onCancel ? t('journal.edit') : t('journal.inputLabel')}
        rows={onCancel ? 3 : 4}
        autoFocus={autoFocus}
        className="block w-full resize-y bg-transparent px-4 py-3 text-sm outline-none placeholder:text-zinc-400"
      />
      <NoteEditorFooter
        length={trimmedLength}
        submitLabel={submitLabel}
        onSubmit={submit}
        onCancel={onCancel}
        canSubmit={canSubmit}
        isSubmitting={isSubmitting}
      />
    </div>
  );
}

function NoteEditorFooter({ length, submitLabel, onSubmit, onCancel, canSubmit, isSubmitting }) {
  const { t } = useSettings();
  return (
    <div className="flex items-center justify-between gap-2 border-t border-zinc-100 px-4 py-2 dark:border-zinc-800">
      <span className={`text-xs ${length > NOTE_MAX ? 'text-red-600' : 'text-zinc-400'}`}>
        {t('media.chars', { count: length, max: NOTE_MAX })}
        <span className="hidden sm:inline"> · {t('journal.hint')}</span>
      </span>
      <div className="flex gap-2">
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded-lg px-3 py-1.5 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800">
            {t('journal.cancel')}
          </button>
        )}
        <button type="button" onClick={onSubmit} disabled={!canSubmit} className="btn-primary flex items-center gap-2 px-4 py-1.5 text-sm">
          {isSubmitting && <Spinner className="h-3.5 w-3.5" />}
          {submitLabel}
        </button>
      </div>
    </div>
  );
}

function NoteCard({ note, onEdit, onDelete }) {
  const { t, language } = useSettings();
  const [isEditing, setIsEditing] = useState(false);
  const wasEdited = note.updatedAt !== note.createdAt;

  async function handleSave(text) {
    const success = await onEdit(note.id, text);
    if (success) setIsEditing(false);
    return success;
  }

  return (
    <li className="relative pl-7" data-testid="note">
      <span className="absolute left-0 top-5 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-zinc-300 bg-white dark:border-zinc-600 dark:bg-zinc-950">
        <span className="h-1 w-1 rounded-full bg-zinc-500" />
      </span>

      {isEditing ? (
        <NoteEditor initialText={note.text} submitLabel={t('journal.save')} onSubmit={handleSave} onCancel={() => setIsEditing(false)} autoFocus />
      ) : (
        <div className="group rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between gap-2">
            <time dateTime={note.createdAt} className="text-xs text-zinc-400">
              {formatDateTime(note.createdAt, language)}
              {wasEdited && ` · ${t('journal.edited')}`}
            </time>
            <div className="flex gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
              <button type="button" onClick={() => setIsEditing(true)} aria-label={t('journal.edit')} className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100">
                <PencilIcon className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => onDelete(note)} aria-label={t('journal.delete')} className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950">
                <TrashIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">{note.text}</p>
        </div>
      )}
    </li>
  );
}

function Journal({ mediaId }) {
  const { t } = useSettings();
  const { notes, isLoading, errorCode, reload, addNote, editNote, removeNote } = useNotes(mediaId);
  const [noteToDelete, setNoteToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  async function confirmDelete() {
    setIsDeleting(true);
    await removeNote(noteToDelete.id);
    setIsDeleting(false);
    setNoteToDelete(null);
  }

  let list;
  if (isLoading) list = <div className="flex justify-center py-8 text-zinc-400"><Spinner /></div>;
  else if (errorCode) list = <ErrorState errorCode={errorCode} onRetry={reload} />;
  else if (notes.length === 0) list = <p className="py-8 text-center text-sm text-zinc-500">{t('journal.empty')}</p>;
  else list = (
    <ol className="relative space-y-4 before:absolute before:bottom-2 before:left-[6px] before:top-2 before:w-px before:bg-zinc-200 dark:before:bg-zinc-800">
      {notes.map((note) => <NoteCard key={note.id} note={note} onEdit={editNote} onDelete={setNoteToDelete} />)}
    </ol>
  );

  return (
    <section aria-labelledby="journal-title">
      <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">{t('journal.label')}</p>
      <div className="mt-1 flex items-end justify-between">
        <h2 id="journal-title" className="text-xl font-semibold">{t('journal.title')}</h2>
        {!isLoading && <span className="text-xs text-zinc-400">{t('journal.count', { count: notes.length })}</span>}
      </div>

      <div className="mt-4"><NoteEditor submitLabel={t('journal.post')} onSubmit={addNote} /></div>
      <div className="mt-6">{list}</div>

      <ConfirmDialog
        isOpen={noteToDelete !== null}
        title={t('journal.deleteTitle')}
        message={t('journal.deleteText')}
        confirmLabel={t('confirm.delete')}
        onConfirm={confirmDelete}
        onCancel={() => setNoteToDelete(null)}
        isLoading={isDeleting}
      />
    </section>
  );
}

export default Journal;
