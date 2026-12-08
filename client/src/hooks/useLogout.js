import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';

export function useLogout() {
  const { logout } = useAuth();
  const { t } = useSettings();
  const navigate = useNavigate();

  return function handleLogout() {
    logout();
    toast(t('auth.loggedOut'));
    navigate('/login');
  };
}
