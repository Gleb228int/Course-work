export function translateError(t, code) {
  if (!code) return null;
  const key = `errors.${code}`;
  const text = t(key);
  return text === key ? t('errors.unknown') : text;
}
