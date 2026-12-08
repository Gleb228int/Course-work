import { Link, NavLink } from 'react-router-dom';
import { useSettings } from '../context/SettingsContext.jsx';
import { BookIcon, PlusIcon } from './Icons.jsx';
import UserMenu from './UserMenu.jsx';

function Header() {
  const { t } = useSettings();

  const navItems = [
    { to: '/', label: t('nav.library'), shortLabel: t('nav.library'), end: true },
    { to: '/graph', label: t('nav.graph'), shortLabel: t('nav.graphShort') },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/90 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/90">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:gap-8 sm:px-6 2xl:max-w-screen-2xl">
        <Link to="/" className="flex shrink-0 items-center gap-2.5 whitespace-nowrap font-bold">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-fg">
            <BookIcon />
          </span>
          <span className="hidden sm:inline">{t('app.name')}</span>
        </Link>

        <nav className="flex h-full items-center gap-4 sm:gap-6">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex h-full items-center whitespace-nowrap border-b-2 text-sm transition-colors ${
                  isActive
                    ? 'border-zinc-900 font-medium text-zinc-900 dark:border-zinc-100 dark:text-zinc-100'
                    : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`
              }
            >
              <span className="hidden sm:inline">{item.label}</span>
              <span className="sm:hidden">{item.shortLabel}</span>
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <Link
            to="/media/new"
            aria-label={t('nav.addMedia')}
            className="btn-primary flex items-center gap-1.5 whitespace-nowrap px-3 py-2 text-sm"
          >
            <PlusIcon />
            <span className="hidden lg:inline">{t('nav.addMedia')}</span>
          </Link>
          <UserMenu />
        </div>
      </div>
    </header>
  );
}

export default Header;
