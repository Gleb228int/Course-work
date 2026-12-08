import { useSettings } from '../context/SettingsContext.jsx';
import { CATEGORIES, STATUSES } from '../constants/media.js';
import { SORT_OPTIONS } from '../hooks/useLibraryFilters.js';
import { SearchIcon, XIcon } from './Icons.jsx';

const SORT_LABEL_KEYS = {
  recent: 'library.sortRecent',
  updated: 'library.sortUpdated',
  title: 'library.sortTitle',
  rating: 'library.sortRating',
};

const SELECT_CLASS =
  'rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-300';

function SearchBox({ value, onChange }) {
  const { t } = useSettings();
  return (
    <div className="relative min-w-0 flex-1 sm:max-w-xs">
      <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={t('library.searchPlaceholder')}
        aria-label={t('library.searchPlaceholder')}
        className="w-full rounded-lg border border-zinc-300 bg-white py-2 pl-9 pr-9 text-sm outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-300 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label={t('library.clearSearch')}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          <XIcon className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

function CategoryTabs({ value, onChange }) {
  const { t } = useSettings();
  const tabs = [{ key: '', label: t('library.all') }, ...CATEGORIES.map((c) => ({ key: c.key, label: t(`category.${c.key}`) }))];

  return (
    <div role="tablist" className="flex overflow-x-auto rounded-lg bg-zinc-100 p-1 dark:bg-zinc-800">
      {tabs.map((tab) => (
        <button
          key={tab.key || 'all'}
          type="button"
          role="tab"
          aria-selected={tab.key === value}
          onClick={() => onChange(tab.key)}
          className={`whitespace-nowrap rounded-md px-3 py-1.5 text-sm transition-colors ${
            tab.key === value ? 'bg-white font-semibold shadow-sm dark:bg-zinc-900' : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

function LibraryFilters({ filtersState }) {
  const { t } = useSettings();
  const { filters } = filtersState;

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-3 lg:flex-row lg:items-center dark:border-zinc-800 dark:bg-zinc-900">
      <SearchBox value={filtersState.searchText} onChange={filtersState.setSearchText} />
      <CategoryTabs value={filters.category} onChange={filtersState.setCategory} />

      <div className="flex gap-2 lg:ml-auto">
        <select value={filters.status} onChange={(e) => filtersState.setStatus(e.target.value)} aria-label={t('library.statusLabel')} className={`${SELECT_CLASS} flex-1`}>
          <option value="">{t('library.allStatuses')}</option>
          {STATUSES.map((status) => (
            <option key={status.key} value={status.key}>{t(`status.${status.key}`)}</option>
          ))}
        </select>
        <select value={filters.sort} onChange={(e) => filtersState.setSort(e.target.value)} aria-label={t('library.sortLabel')} className={`${SELECT_CLASS} flex-1`}>
          {SORT_OPTIONS.map((option) => (
            <option key={option} value={option}>{t(SORT_LABEL_KEYS[option])}</option>
          ))}
        </select>
      </div>
    </div>
  );
}

export default LibraryFilters;
