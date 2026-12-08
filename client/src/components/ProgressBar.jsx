import { useSettings } from '../context/SettingsContext.jsx';
import { formatProgress } from '../utils/format.js';

/** Відсоток приходить із сервера (progress.percent) – клієнт його не обчислює. */
function ProgressBar({ progress, showLabel = true }) {
  const { t } = useSettings();
  const percent = progress.percent ?? 0;

  return (
    <div>
      {showLabel && (
        <div className="mb-1.5 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
          <span>{t('media.progress')}</span>
          <span>{formatProgress(progress, t)}</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress.percent ?? undefined}
        aria-valuetext={progress.percent === null ? t('media.unknownTotal') : `${percent}%`}
        className="h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700"
      >
        <div
          className="h-full rounded-full bg-accent transition-all duration-500"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

export default ProgressBar;
