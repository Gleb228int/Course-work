import { useSettings } from '../context/SettingsContext.jsx';
import { useLogout } from '../hooks/useLogout.js';
import SettingsSection from '../components/settings/SettingsSection.jsx';
import ProfileSection from '../components/settings/ProfileSection.jsx';
import PasswordSection from '../components/settings/PasswordSection.jsx';
import AppearanceSection from '../components/settings/AppearanceSection.jsx';
import { LogOutIcon } from '../components/Icons.jsx';

function SessionSection() {
  const { t } = useSettings();
  const handleLogout = useLogout();

  const logoutButton = (
    <button type="button" onClick={handleLogout} className="flex shrink-0 items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950">
      <LogOutIcon /> {t('nav.logout')}
    </button>
  );
  return <SettingsSection title={t('settings.sessionTitle')} subtitle={t('settings.sessionSubtitle')} action={logoutButton} />;
}

function SettingsPage() {
  const { t } = useSettings();
  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">{t('settings.label')}</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">{t('settings.title')}</h1>
      <p className="mt-1 mb-8 text-zinc-500 dark:text-zinc-400">{t('settings.subtitle')}</p>

      <ProfileSection />
      <PasswordSection />
      <AppearanceSection />
      <SessionSection />
    </div>
  );
}

export default SettingsPage;
