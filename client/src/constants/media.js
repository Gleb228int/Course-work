export const CATEGORIES = [
  { key: 'games', color: '#4d7c5a', gradient: 'from-[#5f7d5f] to-[#2f4a37]' },
  { key: 'movies', color: '#b5774a', gradient: 'from-[#c08457] to-[#6b4430]' },
  { key: 'series', color: '#a33b3b', gradient: 'from-[#a43d3d] to-[#4a1d24]' },
  { key: 'books', color: '#3f6b85', gradient: 'from-[#4d7088] to-[#22394a]' },
];

export const CATEGORY_BY_KEY = Object.fromEntries(CATEGORIES.map((c) => [c.key, c]));

export const STATUSES = [
  { key: 'planned', badge: 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300', dot: 'bg-zinc-400' },
  { key: 'in_progress', badge: 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300', dot: 'bg-blue-500' },
  { key: 'completed', badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300', dot: 'bg-emerald-500' },
  { key: 'dropped', badge: 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300', dot: 'bg-red-500' },
];

export const STATUS_BY_KEY = Object.fromEntries(STATUSES.map((s) => [s.key, s]));

export const PROGRESS_UNITS = ['hours', 'minutes', 'episodes', 'pages', 'percent'];

export const DEFAULT_PROGRESS_UNIT = {
  games: 'hours',
  movies: 'minutes',
  series: 'episodes',
  books: 'pages',
};

export const MEDIA_LIMITS = {
  TITLE_MAX: 200,
  CREATOR_MAX: 100,
  DESCRIPTION_MAX: 2000,
  GENRES_MAX_COUNT: 10,
  GENRE_MAX: 40,
  YEAR_MIN: 1800,
  YEAR_MAX: 2100,
  SEASON_MAX: 100,
  PROGRESS_MAX: 1000000,
  RATING_MIN: 1,
  RATING_MAX: 10,
};

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
