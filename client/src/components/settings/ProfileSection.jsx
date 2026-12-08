import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSettings } from '../../context/SettingsContext.jsx';
import { useProfileForm } from '../../hooks/useProfileForm.js';
import { uploadAvatarRequest, removeAvatarRequest } from '../../services/userService.js';
import { getErrorCode } from '../../services/api.js';
import { translateError } from '../../i18n/translateError.js';
import { ALLOWED_IMAGE_TYPES } from '../../constants/media.js';
import { getImageFileError } from '../../utils/imageFile.js';
import SettingsSection from './SettingsSection.jsx';
import FormField from '../FormField.jsx';
import Avatar from '../Avatar.jsx';
import Spinner from '../Spinner.jsx';

function AvatarEditor() {
  const { user, updateUser } = useAuth();
  const { t } = useSettings();
  const fileInputRef = useRef(null);
  const [isBusy, setIsBusy] = useState(false);

  async function run(request, successKey) {
    setIsBusy(true);
    try {
      updateUser(await request());
      toast.success(t(successKey));
    } catch (error) {
      toast.error(translateError(t, getErrorCode(error)));
    } finally {
      setIsBusy(false);
    }
  }

  function handleFileChange(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    const fileError = getImageFileError(file);
    if (fileError) return toast.error(translateError(t, fileError));
    run(() => uploadAvatarRequest(file), 'settings.avatarUpdated');
  }

  const secondaryButton = 'rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800';

  return (
    <div className="mb-6 flex items-center gap-4">
      <Avatar user={user} className="h-16 w-16 text-lg" />
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <input ref={fileInputRef} type="file" accept={ALLOWED_IMAGE_TYPES.join(',')} onChange={handleFileChange} className="hidden" data-testid="avatar-file" />
          <button type="button" onClick={() => fileInputRef.current.click()} disabled={isBusy} className={secondaryButton}>
            {t('settings.avatarUpload')}
          </button>
          {user.avatarUrl && (
            <button type="button" onClick={() => run(removeAvatarRequest, 'settings.avatarRemoved')} disabled={isBusy} className="rounded-lg px-3 py-2 text-sm text-zinc-500 hover:text-red-600 disabled:opacity-50">
              {t('settings.avatarRemove')}
            </button>
          )}
          {isBusy && <Spinner className="h-4 w-4" />}
        </div>
        <p className="mt-1.5 text-xs text-zinc-500">{t('settings.avatarHint')}</p>
      </div>
    </div>
  );
}

function ProfileSection() {
  const { t } = useSettings();
  const form = useProfileForm();
  const field = (name) => ({ id: name, value: form.values[name], onChange: form.handleChange, onBlur: form.handleBlur, error: form.getFieldError(name) });

  return (
    <SettingsSection title={t('settings.profileTitle')} subtitle={t('settings.profileSubtitle')}>
      <AvatarEditor />
      <form onSubmit={form.handleSubmit} noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField {...field('username')} label={t('auth.username')} hint={t('auth.usernameHint')} autoComplete="username" />
          <FormField {...field('email')} type="email" label={t('auth.email')} hint={t('auth.emailHint')} autoComplete="email" />
        </div>
        <div className="mt-5 flex gap-2">
          <button type="submit" disabled={!form.canSubmit} className="btn-primary flex items-center gap-2 px-4 py-2 text-sm">
            {form.isSubmitting && <Spinner className="h-4 w-4" />}
            {t('settings.saveProfile')}
          </button>
          {form.isDirty && (
            <button type="button" onClick={form.reset} className="rounded-lg px-4 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800">
              {t('settings.cancel')}
            </button>
          )}
        </div>
      </form>
    </SettingsSection>
  );
}

export default ProfileSection;
