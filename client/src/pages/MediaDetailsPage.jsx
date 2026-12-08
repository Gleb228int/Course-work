import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useSettings } from '../context/SettingsContext.jsx';
import { useMediaItem } from '../hooks/useMediaData.js';
import { useWorkspaceActions } from '../hooks/useWorkspaceActions.js';
import { deleteMediaItem } from '../services/mediaService.js';
import { getErrorCode } from '../services/api.js';
import { translateError } from '../i18n/translateError.js';
import { formatDate } from '../utils/format.js';
import { STATUSES } from '../constants/media.js';
import PosterImage from '../components/PosterImage.jsx';
import RatingPicker from '../components/RatingPicker.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Spinner from '../components/Spinner.jsx';
import ProgressControl from '../components/workspace/ProgressControl.jsx';
import RelatedItems from '../components/workspace/RelatedItems.jsx';
import Journal from '../components/workspace/Journal.jsx';
import { CategoryBadge } from '../components/Badges.jsx';
import { ErrorState } from '../components/PageStates.jsx';
import { ArrowLeftIcon, PencilIcon, TrashIcon } from '../components/Icons.jsx';

function DetailRow({ label, value }) {
  if (value === null || value === undefined || value === '') return null;
  return (
    <div className="flex justify-between gap-4 py-1.5 text-sm">
      <dt className="text-zinc-500">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

function SidebarBlock({ children }) {
  return <div className="border-t border-zinc-200 pt-4 dark:border-zinc-800">{children}</div>;
}

function StatusSelect({ value, onChange, disabled }) {
  const { t } = useSettings();
  return (
    <div>
      <label htmlFor="workspace-status" className="mb-1.5 block text-sm font-medium">{t('media.status')}</label>
      <select
        id="workspace-status"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-zinc-900 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900"
      >
        {STATUSES.map((status) => <option key={status.key} value={status.key}>{t(`status.${status.key}`)}</option>)}
      </select>
    </div>
  );
}

function WorkspaceSidebar({ item, actions, onDeleteClick }) {
  const { t, language } = useSettings();
  return (
    <aside className="space-y-4 self-start rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex gap-4">
        <PosterImage url={item.posterUrl} title={item.title} category={item.category} size="sm" className="h-40 w-28 shrink-0 rounded-lg" />
        <div className="min-w-0 space-y-2 self-end">
          <CategoryBadge category={item.category} />
          <h1 className="break-words text-2xl font-bold leading-tight">{item.title}</h1>
          <p className="text-xs text-zinc-500">{[item.creator, item.year].filter(Boolean).join(' · ')}</p>
        </div>
      </div>

      <SidebarBlock><StatusSelect value={item.status} onChange={actions.setStatus} disabled={actions.isSaving} /></SidebarBlock>
      <SidebarBlock><RatingPicker value={item.rating} onChange={actions.setRating} label={t('workspace.rating')} /></SidebarBlock>
      <SidebarBlock><ProgressControl progress={item.progress} onChange={actions.changeProgress} isSaving={actions.isSaving} /></SidebarBlock>

      {(item.season || item.startDate || item.genres.length > 0) && (
        <SidebarBlock>
          <dl>
            <DetailRow label={t('media.season')} value={item.season} />
            <DetailRow label={t('media.startDate')} value={item.startDate ? formatDate(item.startDate, language) : null} />
            <DetailRow label={t('media.genres')} value={item.genres.join(', ')} />
          </dl>
        </SidebarBlock>
      )}

      <SidebarBlock><RelatedItems item={item} onLink={actions.link} onUnlink={actions.unlink} isSaving={actions.isSaving} /></SidebarBlock>

      <SidebarBlock>
        <div className="flex gap-2">
          <Link to={`/media/${item.id}/edit`} className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-zinc-300 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800">
            <PencilIcon /> {t('media.edit')}
          </Link>
          <button type="button" onClick={onDeleteClick} className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-red-200 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950">
            <TrashIcon /> {t('media.delete')}
          </button>
        </div>
      </SidebarBlock>
    </aside>
  );
}

function WorkspaceMain({ item }) {
  const { t } = useSettings();
  return (
    <div className="min-w-0 space-y-8">
      {item.description && (
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-500">{t('media.description')}</h2>
          <p className="mt-2 whitespace-pre-line leading-relaxed text-zinc-700 dark:text-zinc-300">{item.description}</p>
        </section>
      )}
      {/* key: під час переходу на інший запис щоденник створюється заново і вантажить його нотатки */}
      <Journal key={item.id} mediaId={item.id} />
    </div>
  );
}

function useDeleteItem(item) {
  const { t } = useSettings();
  const navigate = useNavigate();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  async function confirmDelete() {
    setIsDeleting(true);
    try {
      await deleteMediaItem(item.id);
      toast.success(t('media.deleted', { title: item.title }));
      navigate('/');
    } catch (error) {
      toast.error(translateError(t, getErrorCode(error)));
      setIsDeleting(false);
      setIsConfirmOpen(false);
    }
  }

  return { isConfirmOpen, isDeleting, open: () => setIsConfirmOpen(true), close: () => setIsConfirmOpen(false), confirmDelete };
}

function Workspace({ item, setItem }) {
  const { t } = useSettings();
  const actions = useWorkspaceActions(item, setItem);
  const deletion = useDeleteItem(item);

  return (
    <div>
      <Link to="/" className="mb-6 inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
        <ArrowLeftIcon /> {t('media.backToLibrary')}
      </Link>
      <div className="grid gap-8 lg:grid-cols-[22rem_1fr]">
        <WorkspaceSidebar item={item} actions={actions} onDeleteClick={deletion.open} />
        <WorkspaceMain item={item} />
      </div>
      <ConfirmDialog
        isOpen={deletion.isConfirmOpen}
        title={t('confirm.deleteTitle')}
        message={t('confirm.deleteText', { title: item.title })}
        confirmLabel={t('confirm.delete')}
        onConfirm={deletion.confirmDelete}
        onCancel={deletion.close}
        isLoading={deletion.isDeleting}
      />
    </div>
  );
}

function MediaDetailsPage() {
  const { t } = useSettings();
  const { id } = useParams();
  const { item, setItem, isLoading, errorCode, reload } = useMediaItem(id);

  if (isLoading) {
    return <div className="flex justify-center py-16 text-zinc-400"><Spinner className="h-8 w-8" label={t('common.loading')} /></div>;
  }
  if (errorCode) {
    return <ErrorState errorCode={errorCode} onRetry={reload} />;
  }
  return <Workspace item={item} setItem={setItem} />;
}

export default MediaDetailsPage;
