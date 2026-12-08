/**
 * У приватному вікні або при забороні cookies звернення до localStorage викидає помилку – тоді
 * вважаємо, що значення немає.
 */

export function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // сховище недоступне – налаштування не збережеться, але й помилки не буде
  }
}

export function removeStorage(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // сховище недоступне – нічого не робимо
  }
}

export const STORAGE_KEYS = {
  TOKEN: 'mediahub_token',
  SETTINGS: 'mediahub_settings',
};
