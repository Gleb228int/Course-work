import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { updateSettingsRequest } from '../services/userService.js';
import { getErrorCode } from '../services/api.js';
import { translateError } from '../i18n/translateError.js';

/**
 * Оптимістичне оновлення: нове значення застосовується одразу, а якщо сервер відповів помилкою –
 * повертаємо попереднє.
 */
export function useAppearanceSettings() {
  const { settings, updateSettings, t } = useSettings();
  const { updateUser } = useAuth();

  async function changeSetting(key, value) {
    if (settings[key] === value) return;
    const previousValue = settings[key];
    updateSettings({ [key]: value });

    try {
      const user = await updateSettingsRequest({ [key]: value });
      updateUser(user);
    } catch (error) {
      updateSettings({ [key]: previousValue });
      toast.error(translateError(t, getErrorCode(error)));
    }
  }

  return { settings, changeSetting };
}
