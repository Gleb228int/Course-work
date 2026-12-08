import { useSettings } from '../../context/SettingsContext.jsx';
import { usePasswordForm } from '../../hooks/usePasswordForm.js';
import SettingsSection from './SettingsSection.jsx';
import FormField from '../FormField.jsx';
import PasswordChecklist from '../PasswordChecklist.jsx';
import Spinner from '../Spinner.jsx';

function PasswordSection() {
  const { t } = useSettings();
  const form = usePasswordForm();
  const field = (name) => ({
    id: name,
    type: 'password',
    value: form.values[name],
    onChange: form.handleChange,
    onBlur: form.handleBlur,
    error: form.getFieldError(name),
  });

  return (
    <SettingsSection title={t('settings.passwordTitle')} subtitle={t('settings.passwordSubtitle')}>
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        <FormField {...field('currentPassword')} label={t('settings.currentPassword')} autoComplete="current-password" />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField {...field('newPassword')} label={t('settings.newPassword')} autoComplete="new-password">
            {form.values.newPassword && <PasswordChecklist password={form.values.newPassword} />}
          </FormField>
          <FormField {...field('confirmPassword')} label={t('settings.confirmNewPassword')} autoComplete="new-password" />
        </div>
        <button type="submit" disabled={!form.canSubmit} className="btn-primary flex items-center gap-2 px-4 py-2 text-sm">
          {form.isSubmitting && <Spinner className="h-4 w-4" />}
          {t('settings.updatePassword')}
        </button>
      </form>
    </SettingsSection>
  );
}

export default PasswordSection;
