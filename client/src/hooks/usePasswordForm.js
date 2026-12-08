import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { useFormState } from './useFormState.js';
import { validatePassword } from '../utils/validation.js';
import { changePasswordRequest } from '../services/userService.js';
import { getErrorCode, getFieldErrors } from '../services/api.js';
import { translateError } from '../i18n/translateError.js';

const EMPTY = { currentPassword: '', newPassword: '', confirmPassword: '' };

function validatePasswordForm(values) {
  const errors = {};
  if (values.currentPassword === '') errors.currentPassword = 'password_required';

  const newPasswordError = validatePassword(values.newPassword);
  if (newPasswordError) errors.newPassword = newPasswordError;
  else if (values.newPassword === values.currentPassword) errors.newPassword = 'password_same';

  if (values.confirmPassword === '' || values.confirmPassword !== values.newPassword) {
    errors.confirmPassword = 'passwords_mismatch';
  }
  return errors;
}

export function usePasswordForm() {
  const { saveToken } = useAuth();
  const { t } = useSettings();
  const form = useFormState(EMPTY, validatePasswordForm);
  const canSubmit = form.isValid && !form.isSubmitting;

  async function handleSubmit(event) {
    event.preventDefault();
    if (!canSubmit) return;
    form.setIsSubmitting(true);
    try {
      const data = await changePasswordRequest(form.values);
      saveToken(data.token);
      form.reset(EMPTY);
      toast.success(t('settings.passwordChanged'));
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      if (Object.keys(fieldErrors).length > 0) form.setServerErrors(fieldErrors);
      else toast.error(translateError(t, getErrorCode(error)));
    } finally {
      form.setIsSubmitting(false);
    }
  }

  return {
    values: form.values, canSubmit, isSubmitting: form.isSubmitting,
    handleChange: form.handleChange, handleBlur: form.handleBlur,
    getFieldError: (field) => form.getFieldError(field),
    handleSubmit,
  };
}
