export const CATEGORIES = ['games', 'movies', 'series', 'books'];

export const STATUSES = ['planned', 'in_progress', 'completed', 'dropped'];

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
  RELATED_MAX: 50,
  PROGRESS_DELTA_MAX: 1000, // скільки можна змінити прогрес за один запит
};

export const NOTE_MAX = 5000;

export const LIST_LIMIT_MAX = 50;

// _id другим ключем – стабільний порядок, якщо час збігся до мілісекунди (ObjectId зростає разом із
// порядком створення)
export const MEDIA_SORT_OPTIONS = {
  recent: { createdAt: -1, _id: -1 },
  updated: { updatedAt: -1, _id: -1 },
  title: { title: 1 },
  rating: { rating: -1, title: 1 },
};

export const USER_LIMITS = {
  EMAIL_MAX: 254,
  USERNAME_MIN: 2,
  USERNAME_MAX: 50,
  PASSWORD_MIN: 8,
  PASSWORD_MAX: 128,
};

export const SETTINGS_OPTIONS = {
  language: ['uk', 'en'],
  theme: ['light', 'dark', 'system'],
  accentColor: ['zinc', 'blue', 'emerald', 'violet', 'rose', 'amber'],
  fontSize: ['small', 'medium', 'large'],
};

export const DEFAULT_SETTINGS = {
  language: 'uk',
  theme: 'system',
  accentColor: 'zinc',
  fontSize: 'medium',
};

export const RATING_MIN = 1;
export const RATING_MAX = 10;

export const LOGIN_RATE_LIMIT = {
  WINDOW_MS: 15 * 60 * 1000,
  MAX_ATTEMPTS: 10,
};

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
