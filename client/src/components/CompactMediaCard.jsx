import { Link } from 'react-router-dom';
import { useSettings } from '../context/SettingsContext.jsx';
import { formatRelativeTime } from '../utils/format.js';
import PosterImage from './PosterImage.jsx';
import ProgressBar from './ProgressBar.jsx';
import { CategoryBadge } from './Badges.jsx';

function CompactMediaCard({ item, timeField, showProgress = false }) {
  const { t, language } = useSettings();
  const timeText = formatRelativeTime(item[timeField], language);
  const timeLabel = timeField === 'updatedAt' ? t('dashboard.updated', { time: timeText }) : t('dashboard.added', { time: timeText });

  return (
    <Link
      to={`/media/${item.id}`}
      data-testid="compact-card"
      // min-w-0: елемент сітки за замовчуванням не може бути вужчим за свій вміст, і довга назва
      // (що обрізається трикрапкою) розсувала картку за край екрана на телефоні
      className="group flex min-w-0 gap-3 rounded-xl border border-zinc-200 bg-white p-3 transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900"
    >
      <PosterImage url={item.posterUrl} title={item.title} category={item.category} size="sm" className="h-20 w-14 shrink-0 rounded-md" />
      <div className="flex min-w-0 flex-1 flex-col">
        <div><CategoryBadge category={item.category} /></div>
        <h3 className="mt-1 truncate text-sm font-semibold group-hover:underline">{item.title}</h3>
        <p className="text-xs text-zinc-400">{timeLabel}</p>
        {showProgress && (
          <div className="mt-auto pt-1">
            <ProgressBar progress={item.progress} />
          </div>
        )}
      </div>
    </Link>
  );
}

export default CompactMediaCard;
