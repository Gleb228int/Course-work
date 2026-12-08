import { useSettings } from '../context/SettingsContext.jsx';
import { CATEGORIES } from '../constants/media.js';
import { ChevronRightIcon } from './Icons.jsx';

function CategoryTiles({ counts, activeCategory, onSelect }) {
  const { t } = useSettings();

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {CATEGORIES.map((category) => {
        const isActive = category.key === activeCategory;
        return (
          <button
            key={category.key}
            type="button"
            onClick={() => onSelect(category.key)}
            aria-pressed={isActive}
            className={`group flex items-center gap-3 overflow-hidden rounded-xl border bg-white p-4 text-left transition-all hover:shadow-md dark:bg-zinc-900 ${
              isActive ? 'border-zinc-900 ring-1 ring-zinc-900 dark:border-zinc-100 dark:ring-zinc-100' : 'border-zinc-200 dark:border-zinc-800'
            }`}
          >
            <span className="h-10 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: category.color }} />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{t(`category.${category.key}`)}</span>
              <span className="block text-xs text-zinc-500">
                {t('library.count', { count: counts ? counts[category.key] : '…' })}
              </span>
            </span>
            <ChevronRightIcon className="h-4 w-4 text-zinc-400 transition-transform group-hover:translate-x-0.5" />
          </button>
        );
      })}
    </div>
  );
}

export default CategoryTiles;
