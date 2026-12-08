import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { useFormState } from './useFormState.js';
import { validateAuthForm } from '../utils/validation.js';
import { getErrorCode, getFieldErrors } from '../services/api.js';
import { translateError } from '../i18n/translateError.js';

const EMPTY_VALUES = { email: '', username: '', password: '', confirmPassword: '' };

const FIELD_BY_SERVER_CODE = {
  email_taken: 'email',
  username_taken: 'username',
};

/**
 * Помилку поля показуємо лише після того, як користувач залишив поле (touched), щоб не сваритися на
 * недописаний e-mail.
 */
export function useAuthForm(mode) {
  const { login, register } = useAuth();
  const { t } = useSettings();
  const navigate = useNavigate();
  const location = useLocation();
  const form = useFormState(EMPTY_VALUES, (values) => validateAuthForm(mode, values));

  function isFieldValid(field) {
    return Boolean(form.touched[field] && !form.clientErrors[field] && !form.getFieldError(field));
  }

  function handleServerError(error) {
    const code = getErrorCode(error);
    const field = FIELD_BY_SERVER_CODE[code];
    if (field) form.setServerErrors({ [field]: code });
    else if (code === 'validation_error') form.setServerErrors(getFieldErrors(error));
    else toast.error(translateError(t, code));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!form.isValid || form.isSubmitting) return;

    form.setIsSubmitting(true);
    try {
      const user = mode === 'login' ? await login(form.values) : await register(form.values);
      toast.success(t('auth.welcome', { name: user.username }));
      navigate(location.state?.from || '/', { replace: true });
    } catch (error) {
      handleServerError(error);
      form.setIsSubmitting(false);
    }
  }

  return {
    values: form.values,
    isSubmitting: form.isSubmitting,
    isFormValid: form.isValid,
    handleChange: form.handleChange,
    handleBlur: form.handleBlur,
    handleSubmit,
    getFieldError: (field) => form.getFieldError(field),
    isFieldValid,
  };
}
