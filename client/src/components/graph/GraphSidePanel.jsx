import { Link } from 'react-router-dom';
import { useSettings } from '../../context/SettingsContext.jsx';
import { useServerData } from '../../hooks/useMediaData.js';
import { fetchNotes } from '../../services/noteService.js';
import { formatDateTime } from '../../utils/format.js';
import { truncate } from '../../utils/graphDraw.js';
import { CATEGORY_BY_KEY } from '../../constants/media.js';
import PosterImage from '../PosterImage.jsx';
import ProgressBar from '../ProgressBar.jsx';
import Spinner from '../Spinner.jsx';
import { CategoryBadge, StatusBadge } from '../Badges.jsx';
import { ChevronRightIcon, StarIcon, XIcon } from '../Icons.jsx';

const RECENT_NOTES_COUNT = 3;

function NodeRow({ node, onSelect }) {
  return (
    <li>
      <button type="button" onClick={() => onSelect(node.id)} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800">
        <span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-zinc-200 font-serif text-xs dark:border-zinc-700" style={{ color: CATEGORY_BY_KEY[node.category].color }}>
          {node.title.charAt(0).toUpperCase()}
        </span>
        <span className="flex-1 truncate">{node.title}</span>
        <ChevronRightIcon className="h-3.5 w-3.5 text-zinc-400" />
      </button>
    </li>
  );
}

function PanelSection({ title, count, children }) {
  return (
    <section className="border-t border-zinc-200 pt-4 dark:border-zinc-800">
      <div className="mb-2 flex items-center justify-between text-sm font-medium">
        <h3>{title}</h3>
        {count !== undefined && <span className="text-xs text-zinc-400">{count}</span>}
      </div>
      {children}
    </section>
  );
}

function RecentNotes({ mediaId }) {
  const { t, language } = useSettings();
  const { data: notes, isLoading } = useServerData(() => fetchNotes(mediaId), [], mediaId);

  if (isLoading) return <div className="flex justify-center py-3 text-zinc-400"><Spinner className="h-4 w-4" /></div>;
  if (notes.length === 0) return <p className="text-xs text-zinc-400">{t('graph.noNotes')}</p>;
  return (
    <ul className="space-y-2" data-testid="panel-notes">
      {notes.slice(0, RECENT_NOTES_COUNT).map((note) => (
        <li key={note.id} className="rounded-lg bg-zinc-50 p-2.5 dark:bg-zinc-800">
          <time className="block text-[10px] text-zinc-400">{formatDateTime(note.createdAt, language)}</time>
          <p className="mt-0.5 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">{truncate(note.text, 140)}</p>
        </li>
      ))}
    </ul>
  );
}

function ItemDetails({ node, nodesById, onSelect }) {
  const { t } = useSettings();
  const connected = node.relatedIds.map((id) => nodesById.get(id)).filter(Boolean);

  return (
    <div className="space-y-4">
      <div className="flex gap-3">
        <PosterImage url={node.posterUrl} title={node.title} category={node.category} size="sm" className="h-24 w-16 shrink-0 rounded-md" />
        <div className="min-w-0 space-y-1.5">
          <CategoryBadge category={node.category} />
          <h2 className="break-words font-semibold leading-snug">{node.title}</h2>
          <StatusBadge status={node.status} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 border-t border-zinc-200 pt-4 text-sm dark:border-zinc-800">
        <div>
          <p className="text-xs text-zinc-500">{t('media.rating')}</p>
          <p className="mt-0.5 flex items-center gap-1 font-semibold"><StarIcon className="h-3 w-3" />{node.rating === null ? '—' : `${node.rating}/10`}</p>
        </div>
        <div className="border-l border-zinc-200 pl-3 dark:border-zinc-800">
          <ProgressBar progress={node.progress} />
        </div>
      </div>

      <PanelSection title={t('graph.connected')} count={connected.length}>
        {connected.length === 0 ? <p className="text-xs text-zinc-400">{t('graph.noConnections')}</p> : (
          <ul>{connected.map((other) => <NodeRow key={other.id} node={other} onSelect={onSelect} />)}</ul>
        )}
      </PanelSection>

      <PanelSection title={t('graph.recentNotes')}>
        <RecentNotes key={node.id} mediaId={node.id} />
      </PanelSection>

      <Link to={`/media/${node.id}`} className="block btn-primary py-2.5 text-center text-sm">
        {t('graph.open')}
      </Link>
    </div>
  );
}

function CategoryDetails({ node, allNodes, onSelect }) {
  const { t } = useSettings();
  const items = allNodes.filter((other) => other.type === 'item' && other.category === node.category);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="h-10 w-1.5 rounded-full" style={{ backgroundColor: CATEGORY_BY_KEY[node.category].color }} />
        <h2 className="text-lg font-semibold">{t(`category.${node.category}`)}</h2>
      </div>
      <PanelSection title={t('graph.categoryItems')} count={items.length}>
        <ul>{items.map((item) => <NodeRow key={item.id} node={item} onSelect={onSelect} />)}</ul>
      </PanelSection>
    </div>
  );
}

function GraphSidePanel({ node, allNodes, onSelect, onClose }) {
  const { t } = useSettings();
  const nodesById = new Map(allNodes.map((other) => [other.id, other]));

  return (
    <aside
      aria-label={t('graph.details')}
      className="absolute inset-x-0 bottom-0 z-20 max-h-[65%] overflow-y-auto rounded-t-2xl border-t border-zinc-200 bg-white p-5 shadow-2xl sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-80 sm:rounded-none sm:border-l sm:border-t-0 sm:shadow-none dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="mb-4 flex items-start justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500">{t('graph.selected')}</p>
          <p className="text-lg font-semibold">{t('graph.details')}</p>
        </div>
        <button type="button" onClick={onClose} aria-label={t('common.close')} className="rounded-lg border border-zinc-200 p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-100">
          <XIcon />
        </button>
      </div>
      {node.type === 'item'
        ? <ItemDetails node={node} nodesById={nodesById} onSelect={onSelect} />
        : <CategoryDetails node={node} allNodes={allNodes} onSelect={onSelect} />}
    </aside>
  );
}

export default GraphSidePanel;
