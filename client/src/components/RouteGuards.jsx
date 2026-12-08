import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import Spinner from './Spinner.jsx';

function FullScreenLoader() {
  const { t } = useSettings();
  return (
    <div className="flex min-h-screen items-center justify-center text-zinc-400">
      <Spinner className="h-8 w-8" label={t('common.loading')} />
    </div>
  );
}

/**
 * Гостя перенаправляє на /login і запам’ятовує, куди він ішов (state.from). Після добровільного виходу
 * сторінку не запам’ятовуємо.
 */
export function ProtectedRoute() {
  const { user, isChecking, isManualLogout } = useAuth();
  const location = useLocation();

  if (isChecking) return <FullScreenLoader />;
  if (!user) {
    const state = isManualLogout ? undefined : { from: location.pathname };
    return <Navigate to="/login" replace state={state} />;
  }
  return <Outlet />;
}

/**
 * Після успішного входу цей компонент рендериться раніше, ніж форма викликає navigate(), тому адресу
 * повернення (state.from) враховуємо і тут.
 */
export function GuestRoute() {
  const { user, isChecking } = useAuth();
  const location = useLocation();

  if (isChecking) return <FullScreenLoader />;
  if (user) return <Navigate to={location.state?.from || '/'} replace />;
  return <Outlet />;
}
