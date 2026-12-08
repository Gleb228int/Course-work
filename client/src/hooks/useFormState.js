import { useState } from 'react';
import { useSettings } from '../context/SettingsContext.jsx';
import { translateError } from '../i18n/translateError.js';

/**
 * touched – поля, які користувач уже залишив (помилки показуємо лише для них); серверна помилка
 * важливіша за клієнтську.
 */
export function useFormState(initialValues, validate) {
  const { t } = useSettings();
  const [values, setValues] = useState(initialValues);
  const [touched, setTouched] = useState({});
  const [serverErrors, setServerErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const clientErrors = validate(values);
  const isValid = Object.keys(clientErrors).length === 0;

  function updateValue(name, value) {
    setValues((previous) => ({ ...previous, [name]: value }));
    setServerErrors((previous) => ({ ...previous, [name]: undefined }));
  }

  function handleChange(event) {
    updateValue(event.target.name, event.target.value);
  }

  function handleBlur(event) {
    markTouched(event.target.name);
  }

  function markTouched(name) {
    setTouched((previous) => ({ ...previous, [name]: true }));
  }

  /** Серверна помилка важливіша за клієнтську. */
  function getFieldError(field, isTouched = touched[field]) {
    return translateError(t, serverErrors[field] || (isTouched ? clientErrors[field] : null));
  }

  function reset(newValues = initialValues) {
    setValues(newValues);
    setTouched({});
    setServerErrors({});
  }

  return {
    values, touched, clientErrors, isValid, isSubmitting, setIsSubmitting, setValues, setServerErrors,
    updateValue, handleChange, handleBlur, markTouched, getFieldError, reset,
  };
}
