import { useSettings } from '../../context/SettingsContext.jsx';
import ProgressBar from '../ProgressBar.jsx';
import { PlusIcon } from '../Icons.jsx';

function ProgressControl({ progress, onChange, isSaving }) {
  const { t } = useSettings();
  const limit = progress.unit === 'percent' ? 100 : progress.total;
  const atStart = progress.current <= 0;
  const atEnd = limit !== null && progress.current >= limit;

  const stepButtonClass =
    'flex h-9 w-9 items-center justify-center text-lg text-zinc-600 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 dark:text-zinc-300 dark:hover:bg-zinc-800';

  return (
    <div className="space-y-3">
      <ProgressBar progress={progress} />
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center overflow-hidden rounded-lg border border-zinc-300 dark:border-zinc-700">
          <button type="button" onClick={() => onChange(-1)} disabled={isSaving || atStart} aria-label={t('workspace.decrease')} className={stepButtonClass}>−</button>
          <span data-testid="progress-current" className="min-w-10 border-x border-zinc-300 px-2 text-center text-sm font-semibold leading-9 dark:border-zinc-700">
            {progress.current}
          </span>
          <button type="button" onClick={() => onChange(1)} disabled={isSaving || atEnd} aria-label={t('workspace.increase')} className={stepButtonClass}>+</button>
        </div>
        <button
          type="button"
          onClick={() => onChange(1)}
          disabled={isSaving || atEnd}
          className="flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          <PlusIcon /> {t('workspace.addOne')}
        </button>
      </div>
    </div>
  );
}

export default ProgressControl;
