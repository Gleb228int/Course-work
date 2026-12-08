import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSettings } from '../../context/SettingsContext.jsx';
import { useMediaList } from '../../hooks/useMediaData.js';
import { useDebouncedValue } from '../../hooks/useDebouncedValue.js';
import { CATEGORY_BY_KEY } from '../../constants/media.js';
import Modal from '../Modal.jsx';
import Spinner from '../Spinner.jsx';
import { PlusIcon, SearchIcon, XIcon } from '../Icons.jsx';

function LinkPickerDialog({ item, onPick, onClose }) {
  const { t } = useSettings();
  const searchRef = useRef(null);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const { items, isLoading } = useMediaList({ search: debouncedSearch, sort: 'title' });

  const linkedIds = item.relatedItems.map((related) => related.id);
  const candidates = items.filter((candidate) => candidate.id !== item.id && !linkedIds.includes(candidate.id));

  return (
    <Modal isOpen onClose={onClose} labelledBy="link-title" initialFocusRef={searchRef} className="max-w-md">
      <div className="flex items-center justify-between">
        <h2 id="link-title" className="text-lg font-semibold">{t('workspace.linkTitle')}</h2>
        <button type="button" onClick={onClose} aria-label={t('common.close')} className="rounded p-1 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100">
          <XIcon />
        </button>
      </div>

      <div className="relative mt-4">
        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
        <input
          ref={searchRef}
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t('workspace.linkSearch')}
          aria-label={t('workspace.linkSearch')}
          className="w-full rounded-lg border border-zinc-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900"
        />
      </div>

      <ul className="mt-3 max-h-72 overflow-y-auto" aria-label={t('workspace.linkTitle')}>
        {isLoading && <li className="flex justify-center py-6 text-zinc-400"><Spinner /></li>}
        {!isLoading && candidates.length === 0 && <li className="py-6 text-center text-sm text-zinc-500">{t('workspace.linkEmpty')}</li>}
        {!isLoading && candidates.map((candidate) => (
          <li key={candidate.id}>
            <button type="button" onClick={() => onPick(candidate)} className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: CATEGORY_BY_KEY[candidate.category].color }} />
              <span className="flex-1 truncate">{candidate.title}</span>
              <span className="text-xs text-zinc-400">{t(`category.${candidate.category}`)}</span>
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

function RelatedItems({ item, onLink, onUnlink, isSaving }) {
  const { t } = useSettings();
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  async function handlePick(target) {
    setIsPickerOpen(false);
    await onLink(target);
  }

  return (
    <div>
      <h3 className="mb-2 text-sm font-medium">{t('workspace.related')}</h3>
      <div className="flex flex-wrap gap-2" data-testid="related-items">
        {item.relatedItems.map((related) => (
          <span key={related.id} className="flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 py-1 pl-2 pr-1 text-xs dark:border-zinc-700 dark:bg-zinc-800">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CATEGORY_BY_KEY[related.category]?.color }} />
            <Link to={`/media/${related.id}`} className="max-w-[10rem] truncate hover:underline">{related.title}</Link>
            <button
              type="button"
              onClick={() => onUnlink(related)}
              disabled={isSaving}
              aria-label={t('workspace.unlink', { title: related.title })}
              className="rounded p-0.5 text-zinc-400 hover:bg-zinc-200 hover:text-red-600 dark:hover:bg-zinc-700"
            >
              <XIcon className="h-3 w-3" />
            </button>
          </span>
        ))}
        <button
          type="button"
          onClick={() => setIsPickerOpen(true)}
          disabled={isSaving}
          className="flex items-center gap-1 rounded-md border border-dashed border-zinc-300 px-2 py-1 text-xs text-zinc-600 hover:border-zinc-900 hover:text-zinc-900 disabled:opacity-50 dark:border-zinc-600 dark:text-zinc-300 dark:hover:border-zinc-300"
        >
          <PlusIcon className="h-3 w-3" /> {t('workspace.linkItem')}
        </button>
      </div>
      <p className="mt-2 text-xs text-zinc-400">{t('workspace.relatedHint')}</p>

      {/* Вікно монтується лише коли відкрите – отже, список записів вантажиться лише під час відкриття */}
      {isPickerOpen && <LinkPickerDialog item={item} onPick={handlePick} onClose={() => setIsPickerOpen(false)} />}
    </div>
  );
}

export default RelatedItems;
