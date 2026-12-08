import { useRef } from 'react';
import { useSettings } from '../context/SettingsContext.jsx';
import Modal from './Modal.jsx';
import Spinner from './Spinner.jsx';

function ConfirmDialog({ isOpen, title, message, confirmLabel, onConfirm, onCancel, isLoading = false }) {
  const { t } = useSettings();
  const cancelButtonRef = useRef(null);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      role="alertdialog"
      labelledBy="confirm-title"
      describedBy="confirm-message"
      canClose={!isLoading}
      initialFocusRef={cancelButtonRef}
    >
      <h2 id="confirm-title" className="text-lg font-semibold">{title}</h2>
      <p id="confirm-message" className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{message}</p>

      <div className="mt-6 flex justify-end gap-2">
        <button
          ref={cancelButtonRef}
          type="button"
          onClick={onCancel}
          disabled={isLoading}
          className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          {t('confirm.cancel')}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={isLoading}
          className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
        >
          {isLoading && <Spinner className="h-4 w-4" />}
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export default ConfirmDialog;
