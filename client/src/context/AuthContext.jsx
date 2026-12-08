import { createContext, useContext, useEffect, useState } from 'react';
import { getMeRequest, loginRequest, registerRequest } from '../services/authService.js';
import { setUnauthorizedHandler } from '../services/api.js';
import { readStorage, writeStorage, removeStorage, STORAGE_KEYS } from '../utils/storage.js';
import { useSettings } from './SettingsContext.jsx';

const AuthContext = createContext(null);

function useRestoreSession(onUser, onDone) {
  useEffect(() => {
    async function restoreSession() {
      if (!readStorage(STORAGE_KEYS.TOKEN)) {
        onDone();
        return;
      }
      try {
        const data = await getMeRequest();
        onUser(data.user);
      } catch {
        removeStorage(STORAGE_KEYS.TOKEN);
      } finally {
        onDone();
      }
    }
    restoreSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/**
 * Якщо будь-який захищений запит повернув 401 – сесія закінчилася: видаляємо токен і повідомляємо про це.
 * @param {() => void} onExpired
 */
function useSessionExpiry(onExpired) {
  useEffect(() => {
    setUnauthorizedHandler(() => {
      removeStorage(STORAGE_KEYS.TOKEN);
      onExpired();
    });
    return () => setUnauthorizedHandler(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

export function AuthProvider({ children }) {
  const { settings, replaceSettings } = useSettings();
  const [user, setUser] = useState(null);
  const [isChecking, setIsChecking] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);
  // true після добровільного виходу: тоді під час наступного входу не потрібно повертати на попередню сторінку
  const [isManualLogout, setIsManualLogout] = useState(false);

  function applyUser(newUser) {
    setUser(newUser);
    if (newUser.settings) {
      replaceSettings(newUser.settings);
    }
  }

  function saveToken(token) {
    writeStorage(STORAGE_KEYS.TOKEN, token);
  }

  function saveSession(data) {
    saveToken(data.token);
    applyUser(data.user);
    setSessionExpired(false);
    setIsManualLogout(false);
  }

  function logout() {
    removeStorage(STORAGE_KEYS.TOKEN);
    setIsManualLogout(true);
    setUser(null);
  }

  async function login(credentials) {
    const data = await loginRequest(credentials);
    saveSession(data);
    return data.user;
  }

  async function register(formData) {
    const data = await registerRequest({ ...formData, settings });
    saveSession(data);
    return data.user;
  }

  useRestoreSession(applyUser, () => setIsChecking(false));
  useSessionExpiry(() => {
    setUser(null);
    setSessionExpired(true);
  });

  const value = { user, isChecking, sessionExpired, isManualLogout, login, register, logout, updateUser: setUser, saveToken };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth має використовуватися всередині <AuthProvider>');
  }
  return context;
}
