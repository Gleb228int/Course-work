import { useState } from 'react';
import toast from 'react-hot-toast';
import { useSettings } from '../context/SettingsContext.jsx';
import { getErrorCode } from '../services/api.js';
import { translateError } from '../i18n/translateError.js';
import {
  patchMediaItem,
  changeMediaProgress,
  linkMediaItems,
  unlinkMediaItems,
} from '../services/mediaService.js';

export function useWorkspaceActions(item, setItem) {
  const { t } = useSettings();
  const [isSaving, setIsSaving] = useState(false);

  async function run(request, successMessage) {
    setIsSaving(true);
    try {
      setItem(await request());
      if (successMessage) toast.success(successMessage);
      return true;
    } catch (error) {
      toast.error(translateError(t, getErrorCode(error)));
      return false;
    } finally {
      setIsSaving(false);
    }
  }

  return {
    isSaving,
    setStatus: (status) => run(() => patchMediaItem(item.id, { status })),
    setRating: (rating) => run(() => patchMediaItem(item.id, { rating })),
    changeProgress: (delta) => run(() => changeMediaProgress(item.id, delta)),
    link: (target) => run(() => linkMediaItems(item.id, target.id), t('workspace.linked', { title: target.title })),
    unlink: (target) => run(() => unlinkMediaItems(item.id, target.id), t('workspace.unlinked')),
  };
}
