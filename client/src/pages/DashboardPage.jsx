import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { useMediaList, useMediaStats } from '../hooks/useMediaData.js';
import { useLibraryFilters } from '../hooks/useLibraryFilters.js';
import { formatLongDate, getGreetingKey } from '../utils/format.js';
import StatCards from '../components/StatCards.jsx';
import CompactMediaCard from '../components/CompactMediaCard.jsx';
import CategoryTiles from '../components/CategoryTiles.jsx';
import LibraryFilters from '../components/LibraryFilters.jsx';
import MediaCard from '../components/MediaCard.jsx';
import { ErrorState, MediaCardSkeleton } from '../components/PageStates.jsx';
import { PlusIcon } from '../components/Icons.jsx';

const DASHBOARD_BLOCK_SIZE = 4;
const SKELETON_COUNT = 4;

function SectionTitle({ title, subtitle, action }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-xl font-semibold">{title}</h2>
        {subtitle && <p className="text-sm text-zinc-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

function Greeting() {
  const { user } = useAuth();
  const { t, language } = useSettings();
  // Час фіксуємо один раз: рендер має давати однаковий результат.
  const [now] = useState(() => new Date());

  return (
    <section className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">{t('dashboard.label')}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">{t(getGreetingKey(now.getHours()), { name: user.username })}</h1>
        <p className="mt-1 text-zinc-500 dark:text-zinc-400">{t('dashboard.subtitle')}</p>
      </div>
      <p className="text-sm text-zinc-500">{formatLongDate(now, language)}</p>
    </section>
  );
}

function CompactRow({ items, isLoading, timeField, showProgress, emptyText }) {
  if (isLoading) {
    return <div className="h-24 animate-pulse rounded-xl bg-zinc-200 dark:bg-zinc-800" />;
  }
  if (items.length === 0) {
    return <p className="rounded-xl border border-dashed border-zinc-300 px-4 py-6 text-center text-sm text-zinc-500 dark:border-zinc-700">{emptyText}</p>;
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => <CompactMediaCard key={item.id} item={item} timeField={timeField} showProgress={showProgress} />)}
    </div>
  );
}

function WelcomeEmpty() {
  const { t } = useSettings();
  return (
    <div className="rounded-2xl border-2 border-dashed border-zinc-300 px-6 py-16 text-center dark:border-zinc-700">
      <h2 className="text-xl font-semibold">{t('dashboard.welcomeTitle')}</h2>
      <p className="mt-1 text-sm text-zinc-500">{t('dashboard.welcomeText')}</p>
      <Link to="/media/new" className="mt-5 inline-flex items-center gap-2 btn-primary px-4 py-2 text-sm">
        <PlusIcon /> {t('library.addFirst')}
      </Link>
    </div>
  );
}

function LibrarySection({ filtersState, sectionRef }) {
  const { t } = useSettings();
  const { items, isLoading, errorCode, reload } = useMediaList(filtersState.filters);

  let content;
  if (errorCode) {
    content = <ErrorState errorCode={errorCode} onRetry={reload} />;
  } else if (!isLoading && items.length === 0) {
    content = (
      <div className="rounded-2xl border border-dashed border-zinc-300 px-6 py-12 text-center dark:border-zinc-700">
        <h3 className="font-semibold">{t('library.noResults')}</h3>
        <p className="mt-1 text-sm text-zinc-500">{t('library.noResultsText')}</p>
        <button type="button" onClick={filtersState.resetFilters} className="mt-4 rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800">
          {t('library.resetFilters')}
        </button>
      </div>
    );
  } else {
    content = (
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {isLoading
          ? Array.from({ length: SKELETON_COUNT }, (_, index) => <MediaCardSkeleton key={index} />)
          : items.map((item) => <MediaCard key={item.id} item={item} />)}
      </div>
    );
  }

  const resetButton = filtersState.hasActiveFilters && (
    <button type="button" onClick={filtersState.resetFilters} className="text-sm text-zinc-500 underline-offset-2 hover:text-zinc-900 hover:underline dark:hover:text-zinc-100">
      {t('library.resetFilters')}
    </button>
  );

  return (
    <section ref={sectionRef} className="scroll-mt-24" aria-labelledby="library-title">
      <SectionTitle
        title={<span id="library-title">{t('library.title')}</span>}
        subtitle={isLoading ? ' ' : t('library.shown', { count: items.length })}
        action={resetButton}
      />
      <div className="mb-5"><LibraryFilters filtersState={filtersState} /></div>
      {content}
    </section>
  );
}

function DashboardPage() {
  const { t } = useSettings();
  const librarySectionRef = useRef(null);
  const filtersState = useLibraryFilters();

  const { stats, isLoading: statsLoading, errorCode: statsError, reload: reloadStats } = useMediaStats();
  const continueList = useMediaList({ status: 'in_progress', sort: 'updated', limit: DASHBOARD_BLOCK_SIZE });
  const recentList = useMediaList({ sort: 'recent', limit: DASHBOARD_BLOCK_SIZE });

  function handleCategorySelect(category) {
    filtersState.setCategory(category === filtersState.filters.category ? '' : category);
    librarySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  if (statsError) {
    return <ErrorState errorCode={statsError} onRetry={reloadStats} />;
  }
  const isLibraryEmpty = !statsLoading && stats.total === 0;

  return (
    <div className="space-y-10">
      <Greeting />
      <StatCards stats={stats} isLoading={statsLoading} />

      {isLibraryEmpty ? (
        <WelcomeEmpty />
      ) : (
        <>
          <section>
            <SectionTitle title={t('dashboard.continue')} />
            <CompactRow items={continueList.items} isLoading={continueList.isLoading} timeField="updatedAt" showProgress emptyText={t('dashboard.continueEmpty')} />
          </section>
          <section>
            <SectionTitle title={t('dashboard.recent')} />
            <CompactRow items={recentList.items} isLoading={recentList.isLoading} timeField="createdAt" />
          </section>
          <section>
            <SectionTitle title={t('dashboard.categories')} />
            <CategoryTiles counts={stats?.byCategory ?? null} activeCategory={filtersState.filters.category} onSelect={handleCategorySelect} />
          </section>
          <LibrarySection filtersState={filtersState} sectionRef={librarySectionRef} />
        </>
      )}
    </div>
  );
}

export default DashboardPage;
