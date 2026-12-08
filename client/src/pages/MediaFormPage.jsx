import { Link, useParams } from 'react-router-dom';
import { useSettings } from '../context/SettingsContext.jsx';
import { useMediaItem } from '../hooks/useMediaData.js';
import MediaForm from '../components/MediaForm.jsx';
import Spinner from '../components/Spinner.jsx';
import { ErrorState } from '../components/PageStates.jsx';
import { ArrowLeftIcon } from '../components/Icons.jsx';

function FormPageShell({ title, subtitle, backTo, children }) {
  const { t } = useSettings();
  return (
    <div className="mx-auto max-w-3xl">
      <Link to={backTo} className="mb-6 inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
        <ArrowLeftIcon /> {t('media.backToLibrary')}
      </Link>
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      {subtitle && <p className="mt-1 text-zinc-500 dark:text-zinc-400">{subtitle}</p>}
      <div className="mt-6">{children}</div>
    </div>
  );
}

export function CreateMediaPage() {
  const { t } = useSettings();
  return (
    <FormPageShell title={t('media.createTitle')} subtitle={t('media.createSubtitle')} backTo="/">
      <MediaForm />
    </FormPageShell>
  );
}

export function EditMediaPage() {
  const { t } = useSettings();
  const { id } = useParams();
  const { item, isLoading, errorCode, reload } = useMediaItem(id);

  let content;
  if (isLoading) {
    content = (
      <div className="flex justify-center py-16 text-zinc-400">
        <Spinner className="h-8 w-8" label={t('common.loading')} />
      </div>
    );
  } else if (errorCode) {
    content = <ErrorState errorCode={errorCode} onRetry={reload} />;
  } else {
    // key = id запису: якщо відкрити редагування іншого запису, форма створиться заново з його даними
    content = <MediaForm key={item.id} existingItem={item} />;
  }

  return (
    <FormPageShell title={t('media.editTitle')} backTo={`/media/${id}`}>
      {content}
    </FormPageShell>
  );
}
