import { useSettings } from '../context/SettingsContext.jsx';
import { STATUS_BY_KEY } from '../constants/media.js';

export function CategoryBadge({ category }) {
  const { t } = useSettings();
  return (
    <span className="inline-block rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
      {t(`category.${category}`)}
    </span>
  );
}

export function StatusBadge({ status }) {
  const { t } = useSettings();
  const style = STATUS_BY_KEY[status] || STATUS_BY_KEY.planned;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${style.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {t(`status.${status}`)}
    </span>
  );
}
