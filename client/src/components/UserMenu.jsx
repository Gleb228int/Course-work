import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { useDismiss } from '../hooks/useDismiss.js';
import { useLogout } from '../hooks/useLogout.js';
import { ChevronDownIcon, LogOutIcon, SettingsIcon } from './Icons.jsx';
import Avatar from './Avatar.jsx';

function UserMenuDropdown({ onClose }) {
  const { t } = useSettings();
  const handleLogout = useLogout();

  return (
    <div role="menu" className="absolute right-0 z-20 mt-2 w-52 overflow-hidden rounded-xl border border-zinc-200 bg-white py-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
      <Link to="/settings" role="menuitem" onClick={onClose} className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800">
        <SettingsIcon /> {t('nav.settings')}
      </Link>
      <button
        type="button"
        role="menuitem"
        onClick={handleLogout}
        className="flex w-full items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950"
      >
        <LogOutIcon /> {t('nav.logout')}
      </button>
    </div>
  );
}

function UserMenu() {
  const { user } = useAuth();
  const { t } = useSettings();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);
  // useCallback – та сама функція між рендерами, щоб useDismiss не перепідписувався щоразу
  const close = useCallback(() => setIsOpen(false), []);
  useDismiss(menuRef, isOpen, close);

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-label={t('nav.userMenu')}
        className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800"
      >
        <Avatar user={user} />
        <span className="hidden text-left sm:block">
          <span className="block text-sm font-semibold leading-tight">{user.username}</span>
          <span className="block text-xs text-zinc-500 dark:text-zinc-400">{user.email}</span>
        </span>
        <ChevronDownIcon className={`h-4 w-4 text-zinc-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      {isOpen && <UserMenuDropdown onClose={close} />}
    </div>
  );
}

export default UserMenu;
