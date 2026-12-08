import { useSettings } from '../context/SettingsContext.jsx';
import { BookIcon, CheckIcon, ListIcon, PlayIcon } from './Icons.jsx';

function StatCard({ label, value, hint, icon, iconClass, testId }) {
  return (
    <div data-testid={testId} className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-start justify-between">
        <span className="text-sm text-zinc-500 dark:text-zinc-400">{label}</span>
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${iconClass}`}>{icon}</span>
      </div>
      <p className="mt-1 text-3xl font-bold" data-testid={`${testId}-value`}>{value}</p>
      <p className="mt-4 border-t border-zinc-100 pt-3 text-xs text-zinc-400 dark:border-zinc-800">{hint}</p>
    </div>
  );
}

function StatCardSkeleton() {
  return (
    <div data-testid="stat-skeleton" className="h-[8.5rem] animate-pulse rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="h-3 w-20 rounded bg-zinc-200 dark:bg-zinc-800" />
      <div className="mt-3 h-7 w-10 rounded bg-zinc-200 dark:bg-zinc-800" />
    </div>
  );
}

function StatCards({ stats, isLoading }) {
  const { t } = useSettings();

  if (isLoading || !stats) {
    return (
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[1, 2, 3, 4].map((key) => <StatCardSkeleton key={key} />)}
      </div>
    );
  }

  const cards = [
    { testId: 'stat-total', label: t('stats.total'), value: stats.total, hint: t('stats.addedThisMonth', { count: stats.addedThisMonth }), icon: <BookIcon />, iconClass: 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300' },
    { testId: 'stat-in-progress', label: t('stats.inProgress'), value: stats.byStatus.in_progress, hint: t('stats.percentOfLibrary', { percent: stats.percentInProgress }), icon: <PlayIcon />, iconClass: 'bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-300' },
    { testId: 'stat-completed', label: t('stats.completed'), value: stats.byStatus.completed, hint: t('stats.percentCompleted', { percent: stats.percentCompleted }), icon: <CheckIcon />, iconClass: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300' },
    { testId: 'stat-planned', label: t('stats.planned'), value: stats.byStatus.planned, hint: t('stats.upNext'), icon: <ListIcon />, iconClass: 'bg-orange-50 text-orange-600 dark:bg-orange-950 dark:text-orange-300' },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {cards.map((card) => <StatCard key={card.testId} {...card} />)}
    </div>
  );
}

export default StatCards;
