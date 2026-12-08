import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useSettings } from '../context/SettingsContext.jsx';
import { useFormState } from './useFormState.js';
import { EMPTY_MEDIA_FORM, itemToForm, formToPayload, validateMediaForm } from '../utils/mediaForm.js';
import { DEFAULT_PROGRESS_UNIT } from '../constants/media.js';
import { createMediaItem, updateMediaItem } from '../services/mediaService.js';
import { getErrorCode, getFieldErrors } from '../services/api.js';
import { translateError } from '../i18n/translateError.js';

export function useMediaForm(existingItem) {
  const { t } = useSettings();
  const navigate = useNavigate();
  const isEdit = Boolean(existingItem);
  const form = useFormState(isEdit ? itemToForm(existingItem) : EMPTY_MEDIA_FORM, validateMediaForm);
  const [isUploading, setIsUploading] = useState(false);

  /** У полів без blur (оцінка, постер) помилка показується одразу після зміни. */
  function setField(name, value) {
    form.updateValue(name, value);
    form.markTouched(name);
  }

  function setCategory(category) {
    form.setValues((previous) => ({ ...previous, category, progressUnit: DEFAULT_PROGRESS_UNIT[category] }));
  }

  /** Помилку прогресу показуємо, якщо зачеплено будь-яке з полів прогресу. */
  function getFieldError(field) {
    const isProgressTouched = form.touched.progressCurrent || form.touched.progressTotal;
    return form.getFieldError(field, field === 'progress' ? isProgressTouched : form.touched[field]);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!form.isValid || form.isSubmitting || isUploading) return;

    form.setIsSubmitting(true);
    try {
      const payload = formToPayload(form.values);
      const saved = isEdit ? await updateMediaItem(existingItem.id, payload) : await createMediaItem(payload);
      toast.success(isEdit ? t('media.saved') : t('media.created', { title: saved.title }));
      navigate(`/media/${saved.id}`);
    } catch (error) {
      const code = getErrorCode(error);
      if (code === 'validation_error') form.setServerErrors(getFieldErrors(error));
      toast.error(translateError(t, code));
      form.setIsSubmitting(false);
    }
  }

  return {
    values: form.values, isEdit, isFormValid: form.isValid, isSubmitting: form.isSubmitting,
    isUploading, setIsUploading, setField, setCategory,
    handleChange: form.handleChange, handleBlur: form.handleBlur, handleSubmit, getFieldError,
  };
}
