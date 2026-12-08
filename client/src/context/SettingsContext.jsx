import { createContext, useContext, useEffect, useLayoutEffect, useState } from 'react';
import { translations } from '../i18n/translations.js';
import { readStorage, writeStorage, STORAGE_KEYS } from '../utils/storage.js';
import { ACCENT_COLORS, FONT_SIZES, THEMES, DEFAULT_SETTINGS } from '../constants/appearance.js';

const SettingsContext = createContext(null);

function sanitizeSettings(raw) {
  const value = raw || {};
  return {
    language: translations[value.language] ? value.language : DEFAULT_SETTINGS.language,
    theme: THEMES.includes(value.theme) ? value.theme : DEFAULT_SETTINGS.theme,
    accentColor: ACCENT_COLORS[value.accentColor] ? value.accentColor : DEFAULT_SETTINGS.accentColor,
    fontSize: FONT_SIZES[value.fontSize] ? value.fontSize : DEFAULT_SETTINGS.fontSize,
  };
}

function loadSettings() {
  try {
    return sanitizeSettings(JSON.parse(readStorage(STORAGE_KEYS.SETTINGS)));
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function systemPrefersDark() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function applyToDocument(settings) {
  const root = document.documentElement;
  const isDark = settings.theme === 'dark' || (settings.theme === 'system' && systemPrefersDark());
  root.classList.toggle('dark', isDark);

  const palette = ACCENT_COLORS[settings.accentColor][isDark ? 'dark' : 'light'];
  root.style.setProperty('--accent', palette.accent);
  root.style.setProperty('--accent-fg', palette.fg);
  root.style.fontSize = `${FONT_SIZES[settings.fontSize]}px`;
  root.lang = settings.language;
}

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(loadSettings);

  // Під час кожної зміни налаштувань – застосовуємо до сторінки і запам’ятовуємо в браузері.
  // useLayoutEffect (а не useEffect) спрацьовує ДО того, як браузер намалює сторінку,
  // тому немає «блимання» світлої теми перед темною.
  useLayoutEffect(() => {
    applyToDocument(settings);
    writeStorage(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  }, [settings]);

  // Тема «Як у системі»: стежимо, чи користувач перемкне тему в самій операційній системі
  useEffect(() => {
    if (settings.theme !== 'system') return;
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => applyToDocument(settings);
    query.addEventListener('change', handleChange);
    return () => query.removeEventListener('change', handleChange);
  }, [settings]);

  function updateSettings(changes) {
    setSettings((previous) => sanitizeSettings({ ...previous, ...changes }));
  }

  function replaceSettings(newSettings) {
    setSettings(sanitizeSettings(newSettings));
  }

  /** Якщо ключа немає у словнику – повертає сам ключ, тому пропущений переклад одразу помітний. */
  function t(key, params) {
    let text = translations[settings.language][key];
    if (text === undefined) {
      return key;
    }
    if (params) {
      for (const name of Object.keys(params)) {
        text = text.replace(`{${name}}`, params[name]);
      }
    }
    return text;
  }

  const value = {
    settings,
    language: settings.language,
    setLanguage: (language) => updateSettings({ language }),
    updateSettings,
    replaceSettings,
    t,
  };
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings має використовуватися всередині <SettingsProvider>');
  }
  return context;
}
