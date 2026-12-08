import { useSettings } from '../context/SettingsContext.jsx';
import { LANGUAGES } from '../i18n/translations.js';

function LanguageSwitcher() {
  const { language, setLanguage } = useSettings();

  return (
    <div className="inline-flex rounded-lg border border-zinc-200 bg-white p-0.5 dark:border-zinc-700 dark:bg-zinc-900">
      {LANGUAGES.map((lang) => {
        const isActive = lang.code === language;
        return (
          <button
            key={lang.code}
            type="button"
            onClick={() => setLanguage(lang.code)}
            aria-pressed={isActive}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
              isActive
                ? 'bg-accent text-accent-fg'
                : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
          >
            {lang.label}
          </button>
        );
      })}
    </div>
  );
}

export default LanguageSwitcher;
