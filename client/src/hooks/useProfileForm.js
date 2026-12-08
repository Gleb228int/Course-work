import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { useFormState } from './useFormState.js';
import { validateEmail, validateUsername } from '../utils/validation.js';
import { updateProfileRequest } from '../services/userService.js';
import { getErrorCode, getFieldErrors } from '../services/api.js';
import { translateError } from '../i18n/translateError.js';

const FIELD_BY_SERVER_CODE = { email_taken: 'email', username_taken: 'username' };

function validateProfile(values) {
  const errors = {};
  const usernameError = validateUsername(values.username);
  const emailError = validateEmail(values.email);
  if (usernameError) errors.username = usernameError;
  if (emailError) errors.email = emailError;
  return errors;
}

export function useProfileForm() {
  const { user, updateUser, saveToken } = useAuth();
  const { t } = useSettings();
  const form = useFormState({ username: user.username, email: user.email }, validateProfile);

  // E-mail порівнюємо без урахування регістру.
  const isDirty =
    form.values.username.trim() !== user.username || form.values.email.trim().toLowerCase() !== user.email;
  const canSubmit = isDirty && form.isValid && !form.isSubmitting;

  function handleServerError(error) {
    const code = getErrorCode(error);
    if (FIELD_BY_SERVER_CODE[code]) form.setServerErrors({ [FIELD_BY_SERVER_CODE[code]]: code });
    else if (code === 'validation_error') form.setServerErrors(getFieldErrors(error));
    else toast.error(translateError(t, code));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!canSubmit) return;
    form.setIsSubmitting(true);
    try {
      const data = await updateProfileRequest({ username: form.values.username.trim(), email: form.values.email.trim() });
      saveToken(data.token);
      updateUser(data.user);
      form.reset({ username: data.user.username, email: data.user.email });
      toast.success(t('settings.profileSaved'));
    } catch (error) {
      handleServerError(error);
    } finally {
      form.setIsSubmitting(false);
    }
  }

  return {
    values: form.values, isDirty, canSubmit, isSubmitting: form.isSubmitting,
    handleChange: form.handleChange, handleBlur: form.handleBlur,
    getFieldError: (field) => form.getFieldError(field),
    reset: () => form.reset({ username: user.username, email: user.email }),
    handleSubmit,
  };
}
