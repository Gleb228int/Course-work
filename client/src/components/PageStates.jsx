import { Link } from 'react-router-dom';
import { useSettings } from '../context/SettingsContext.jsx';
import { translateError } from '../i18n/translateError.js';

export function ErrorState({ errorCode, onRetry }) {
  const { t } = useSettings();
  const isNotFound = errorCode === 'media_not_found';

  return (
    <div role="alert" className="rounded-2xl border border-zinc-200 bg-white px-6 py-12 text-center dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="text-lg font-semibold">{isNotFound ? t('media.notFound') : translateError(t, errorCode)}</h2>
      {isNotFound && <p className="mt-1 text-sm text-zinc-500">{t('media.notFoundText')}</p>}
      <div className="mt-5 flex justify-center gap-2">
        {!isNotFound && onRetry && (
          <button type="button" onClick={onRetry} className="btn-primary px-4 py-2 text-sm">
            {t('library.retry')}
          </button>
        )}
        <Link to="/" className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800">
          {t('media.backToLibrary')}
        </Link>
      </div>
    </div>
  );
}

export function MediaCardSkeleton() {
  return (
    <div data-testid="card-skeleton" className="animate-pulse overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <div className="aspect-[3/2] bg-zinc-200 dark:bg-zinc-800" />
      <div className="space-y-3 p-4">
        <div className="h-3 w-16 rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-4 w-3/4 rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-1.5 rounded bg-zinc-200 dark:bg-zinc-800" />
      </div>
    </div>
  );
}
