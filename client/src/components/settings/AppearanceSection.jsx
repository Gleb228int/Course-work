import { useSettings } from '../../context/SettingsContext.jsx';
import { useAppearanceSettings } from '../../hooks/useAppearanceSettings.js';
import { ACCENT_COLORS, ACCENT_KEYS, FONT_SIZES, THEMES } from '../../constants/appearance.js';
import SettingsSection from './SettingsSection.jsx';
import { CheckIcon, MonitorIcon, MoonIcon, SunIcon } from '../Icons.jsx';

const LANGUAGE_OPTIONS = [
  { value: 'uk', label: 'Українська' },
  { value: 'en', label: 'English' },
];
const THEME_ICONS = { light: <SunIcon />, dark: <MoonIcon />, system: <MonitorIcon /> };

function SegmentedControl({ label, options, value, onChange }) {
  return (
    <div>
      <p className="mb-2 text-sm font-medium">{label}</p>
      <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-800">
        {options.map((option) => {
          const isActive = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={isActive}
              onClick={() => onChange(option.value)}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors ${
                isActive ? 'bg-white font-semibold shadow-sm dark:bg-zinc-900' : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              {option.icon}
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function AccentPicker({ value, onChange }) {
  const { t, settings } = useSettings();
  const isDarkTheme = document.documentElement.classList.contains('dark');

  return (
    <div>
      <p className="mb-2 text-sm font-medium">{t('settings.accent')}</p>
      <div role="radiogroup" aria-label={t('settings.accent')} className="flex flex-wrap gap-3">
        {ACCENT_KEYS.map((key) => {
          const palette = ACCENT_COLORS[key][isDarkTheme ? 'dark' : 'light'];
          const isActive = key === value;
          return (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={isActive}
              aria-label={t(`settings.accent.${key}`)}
              title={t(`settings.accent.${key}`)}
              onClick={() => onChange(key)}
              style={{ backgroundColor: palette.accent, color: palette.fg }}
              className={`flex h-9 w-9 items-center justify-center rounded-full transition-transform hover:scale-110 ${
                isActive ? 'ring-2 ring-zinc-400 ring-offset-2 ring-offset-zinc-50 dark:ring-offset-zinc-950' : ''
              }`}
            >
              {isActive && <CheckIcon className="h-4 w-4" />}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-zinc-500">{t(`settings.accent.${settings.accentColor}`)}</p>
    </div>
  );
}

function AppearanceSection() {
  const { t } = useSettings();
  const { settings, changeSetting } = useAppearanceSettings();

  const themeOptions = THEMES.map((theme) => ({ value: theme, label: t(`settings.theme.${theme}`), icon: THEME_ICONS[theme] }));
  const fontOptions = Object.keys(FONT_SIZES).map((size) => ({
    value: size,
    label: t(`settings.fontSize.${size}`),
    icon: <span aria-hidden="true" style={{ fontSize: `${FONT_SIZES[size]}px` }} className="font-serif leading-none">A</span>,
  }));

  return (
    <SettingsSection title={t('settings.appearanceTitle')} subtitle={t('settings.appearanceSubtitle')}>
      <div className="space-y-6">
        <SegmentedControl label={t('settings.language')} options={LANGUAGE_OPTIONS} value={settings.language} onChange={(v) => changeSetting('language', v)} />
        <SegmentedControl label={t('settings.theme')} options={themeOptions} value={settings.theme} onChange={(v) => changeSetting('theme', v)} />
        <AccentPicker value={settings.accentColor} onChange={(v) => changeSetting('accentColor', v)} />
        <SegmentedControl label={t('settings.fontSize')} options={fontOptions} value={settings.fontSize} onChange={(v) => changeSetting('fontSize', v)} />
      </div>
    </SettingsSection>
  );
}

export default AppearanceSection;
