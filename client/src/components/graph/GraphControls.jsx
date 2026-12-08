import { useState } from 'react';
import { useSettings } from '../../context/SettingsContext.jsx';
import { CATEGORIES, STATUSES } from '../../constants/media.js';
import { MaximizeIcon, RefreshIcon, SearchIcon, ZoomInIcon, ZoomOutIcon, ChevronDownIcon } from '../Icons.jsx';

function CheckboxGroup({ title, options, selected, onToggle }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-zinc-500">{title}</legend>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1">
        {options.map((option) => (
          <label key={option.key} className="flex cursor-pointer items-center gap-1.5 text-xs">
            <input
              type="checkbox"
              checked={selected.includes(option.key)}
              onChange={() => onToggle(option.key)}
              className="h-3.5 w-3.5 accent-zinc-900 dark:accent-zinc-100"
            />
            {option.color && <span className="h-2 w-2 rounded-full" style={{ backgroundColor: option.color }} />}
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function IconButton({ label, onClick, children }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100">
      {children}
    </button>
  );
}

function GraphControls({ search, filters, onToggleFilter, zoom }) {
  const { t } = useSettings();
  // На широкому екрані фільтри відкриті одразу, на телефоні – згорнуті, щоб не закривати граф
  const [isExpanded, setIsExpanded] = useState(() => window.innerWidth >= 640);

  const categoryOptions = CATEGORIES.map((c) => ({ key: c.key, label: t(`category.${c.key}`), color: c.color }));
  const statusOptions = STATUSES.map((s) => ({ key: s.key, label: t(`status.${s.key}`) }));

  function handleSearchKeyDown(event) {
    if (event.key === 'Enter') search.onSearchSubmit();
  }

  return (
    <div className="absolute left-4 top-4 z-10 w-[calc(100%-2rem)] space-y-3 rounded-xl border border-zinc-200 bg-white/95 p-3 shadow-sm backdrop-blur sm:w-64 dark:border-zinc-800 dark:bg-zinc-900/95">
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
        <input
          type="search"
          value={search.search}
          onChange={(event) => search.setSearch(event.target.value)}
          onKeyDown={handleSearchKeyDown}
          placeholder={t('graph.searchPlaceholder')}
          aria-label={t('graph.searchPlaceholder')}
          className="w-full rounded-lg border border-zinc-300 bg-white py-1.5 pl-8 pr-2 text-sm outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900"
        />
      </div>
      {search.hasNoMatches && <p className="text-xs text-zinc-500">{t('graph.noMatches')}</p>}

      <button type="button" onClick={() => setIsExpanded(!isExpanded)} aria-expanded={isExpanded} className="flex w-full items-center justify-between text-xs font-medium text-zinc-600 dark:text-zinc-300">
        {t('graph.filters')}
        <ChevronDownIcon className={`h-3.5 w-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
      </button>
      {isExpanded && (
        <div className="space-y-3">
          <CheckboxGroup title={t('graph.categories')} options={categoryOptions} selected={filters.categories} onToggle={(key) => onToggleFilter('categories', key)} />
          <CheckboxGroup title={t('graph.statuses')} options={statusOptions} selected={filters.statuses} onToggle={(key) => onToggleFilter('statuses', key)} />
        </div>
      )}

      <div className="flex items-center gap-0.5 border-t border-zinc-100 pt-2 dark:border-zinc-800">
        <IconButton label={t('graph.zoomIn')} onClick={zoom.zoomIn}><ZoomInIcon /></IconButton>
        <IconButton label={t('graph.zoomOut')} onClick={zoom.zoomOut}><ZoomOutIcon /></IconButton>
        <IconButton label={t('graph.fit')} onClick={zoom.fit}><MaximizeIcon /></IconButton>
        <IconButton label={t('graph.resetLayout')} onClick={zoom.resetLayout}><RefreshIcon /></IconButton>
        <span className="ml-auto text-xs tabular-nums text-zinc-400" data-testid="zoom-level">{Math.round(zoom.scale * 100)}%</span>
      </div>
    </div>
  );
}

export default GraphControls;
