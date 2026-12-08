import { Link } from 'react-router-dom';
import { useSettings } from '../context/SettingsContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useAuthForm } from '../hooks/useAuthForm.js';
import FormField from '../components/FormField.jsx';
import PasswordChecklist from '../components/PasswordChecklist.jsx';
import LanguageSwitcher from '../components/LanguageSwitcher.jsx';
import Spinner from '../components/Spinner.jsx';
import { BookIcon } from '../components/Icons.jsx';

function AuthPage({ mode }) {
  const { t } = useSettings();
  const isRegister = mode === 'register';

  return (
    <div className="flex min-h-screen">
      <BrandPanel />

      <main className="flex flex-1 flex-col items-center justify-center bg-zinc-100 px-4 py-10 dark:bg-zinc-950">
        <div className="mb-6 flex w-full max-w-md items-center justify-between">
          <div className="flex items-center gap-2 font-bold lg:invisible">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-fg">
              <BookIcon />
            </span>
            {t('app.name')}
          </div>
          <LanguageSwitcher />
        </div>

        <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8 dark:border-zinc-800 dark:bg-zinc-900">
          <ModeTabs mode={mode} />

          <h1 className="mt-6 text-2xl font-bold tracking-tight">
            {isRegister ? t('auth.registerTitle') : t('auth.loginTitle')}
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {isRegister ? t('auth.registerSubtitle') : t('auth.loginSubtitle')}
          </p>

          <AuthForm mode={mode} />

          <p className="mt-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
            {isRegister ? t('auth.haveAccount') : t('auth.noAccount')}{' '}
            <Link to={isRegister ? '/login' : '/register'} className="font-semibold text-zinc-900 hover:underline dark:text-zinc-100">
              {isRegister ? t('auth.loginTab') : t('auth.registerTab')}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

function BrandPanel() {
  const { t } = useSettings();
  return (
    <aside className="hidden flex-1 flex-col justify-center bg-zinc-900 px-12 text-white lg:flex xl:px-24">
      <div className="mb-6 flex h-11 w-11 items-center justify-center rounded-xl bg-white text-zinc-900">
        <BookIcon className="h-5 w-5" />
      </div>
      <h2 className="max-w-md text-5xl font-bold leading-tight tracking-tight">Media Backlog &amp; Review Hub</h2>
      <p className="mt-6 max-w-sm text-zinc-400">{t('auth.registerSubtitle')}</p>
    </aside>
  );
}

function ModeTabs({ mode }) {
  const { t } = useSettings();
  const tabs = [
    { mode: 'login', to: '/login', label: t('auth.loginTab') },
    { mode: 'register', to: '/register', label: t('auth.registerTab') },
  ];
  return (
    <div className="grid grid-cols-2 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-800">
      {tabs.map((tab) => (
        <Link
          key={tab.mode}
          to={tab.to}
          aria-current={tab.mode === mode ? 'page' : undefined}
          className={`rounded-md py-1.5 text-center text-sm font-medium transition-colors ${
            tab.mode === mode
              ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-900 dark:text-zinc-100'
              : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
          }`}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}

function AuthForm({ mode }) {
  const { t } = useSettings();
  const { sessionExpired } = useAuth();
  const form = useAuthForm(mode);
  const isRegister = mode === 'register';

  function fieldProps(name) {
    return {
      id: name,
      value: form.values[name],
      onChange: form.handleChange,
      onBlur: form.handleBlur,
      error: form.getFieldError(name),
      isValid: isRegister && form.isFieldValid(name),
    };
  }

  return (
    <form onSubmit={form.handleSubmit} noValidate className="mt-6 space-y-4">
      {sessionExpired && !isRegister && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200">
          {t('auth.sessionExpired')}
        </p>
      )}

      {isRegister && (
        <FormField {...fieldProps('username')} label={t('auth.username')} placeholder={t('auth.usernamePlaceholder')} hint={t('auth.usernameHint')} autoComplete="username" />
      )}

      <FormField {...fieldProps('email')} type="email" label={t('auth.email')} placeholder={t('auth.emailPlaceholder')} hint={t('auth.emailHint')} autoComplete="email" />

      <FormField {...fieldProps('password')} type="password" label={t('auth.password')} hint={isRegister ? t('auth.passwordHint') : undefined} autoComplete={isRegister ? 'new-password' : 'current-password'}>
        {isRegister && <PasswordChecklist password={form.values.password} />}
      </FormField>

      {isRegister && (
        <FormField {...fieldProps('confirmPassword')} type="password" label={t('auth.confirmPassword')} autoComplete="new-password" />
      )}

      <button
        type="submit"
        disabled={!form.isFormValid || form.isSubmitting}
        className="flex w-full items-center justify-center gap-2 btn-primary py-2.5 text-sm"
      >
        {form.isSubmitting && <Spinner className="h-4 w-4" label={t('common.loading')} />}
        {isRegister ? t('auth.registerButton') : t('auth.loginButton')}
      </button>
    </form>
  );
}

export default AuthPage;
