import {
  CATEGORIES,
  STATUSES,
  PROGRESS_UNITS,
  DEFAULT_PROGRESS_UNIT,
  MEDIA_LIMITS,
  RATING_MIN,
  RATING_MAX,
} from './constants.js';

function isIntegerInRange(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}

function isEmpty(value) {
  return value === undefined || value === null || value === '';
}

function isValidPosterUrl(url) {
  return url === '' || url.startsWith('/uploads/') || /^https?:\/\/\S+$/.test(url);
}

/**
 * Беремо з тіла запиту ЛИШЕ дозволені поля: userId із запиту ігнорується, підмінити власника запису
 * неможливо.
 */
export function pickMediaFields(body) {
  const progress = body.progress || {};
  const category = body.category;

  return {
    title: typeof body.title === 'string' ? body.title.trim() : '',
    category,
    status: body.status || 'planned',
    rating: isEmpty(body.rating) ? null : body.rating,
    creator: typeof body.creator === 'string' ? body.creator.trim() : '',
    year: isEmpty(body.year) ? null : body.year,
    season: category === 'series' && !isEmpty(body.season) ? body.season : null,
    genres: Array.isArray(body.genres) ? body.genres.map((g) => String(g).trim()).filter(Boolean) : [],
    description: typeof body.description === 'string' ? body.description.trim() : '',
    posterUrl: typeof body.posterUrl === 'string' ? body.posterUrl.trim() : '',
    startDate: isEmpty(body.startDate) ? null : body.startDate,
    progress: {
      current: isEmpty(progress.current) ? 0 : progress.current,
      total: isEmpty(progress.total) ? null : progress.total,
      unit: progress.unit || DEFAULT_PROGRESS_UNIT[category] || 'episodes',
    },
  };
}

function validateMainFields(data, errors) {
  if (data.title === '') errors.title = 'title_required';
  else if (data.title.length > MEDIA_LIMITS.TITLE_MAX) errors.title = 'title_too_long';

  if (!CATEGORIES.includes(data.category)) errors.category = 'category_invalid';
  if (!STATUSES.includes(data.status)) errors.status = 'status_invalid';

  if (data.rating !== null && !isIntegerInRange(data.rating, RATING_MIN, RATING_MAX)) {
    errors.rating = 'rating_invalid';
  }
  if (data.creator.length > MEDIA_LIMITS.CREATOR_MAX) errors.creator = 'creator_too_long';
  if (data.description.length > MEDIA_LIMITS.DESCRIPTION_MAX) errors.description = 'description_too_long';
  if (!isValidPosterUrl(data.posterUrl)) errors.posterUrl = 'poster_url_invalid';
}

function validateDetails(data, errors) {
  if (data.year !== null && !isIntegerInRange(data.year, MEDIA_LIMITS.YEAR_MIN, MEDIA_LIMITS.YEAR_MAX)) {
    errors.year = 'year_invalid';
  }
  if (data.season !== null && !isIntegerInRange(data.season, 1, MEDIA_LIMITS.SEASON_MAX)) {
    errors.season = 'season_invalid';
  }

  const tooManyGenres = data.genres.length > MEDIA_LIMITS.GENRES_MAX_COUNT;
  const genreTooLong = data.genres.some((genre) => genre.length > MEDIA_LIMITS.GENRE_MAX);
  if (tooManyGenres || genreTooLong) errors.genres = 'genres_invalid';

  if (data.startDate !== null && Number.isNaN(new Date(data.startDate).getTime())) {
    errors.startDate = 'start_date_invalid';
  }
}

function validateProgress(progress, errors) {
  if (!PROGRESS_UNITS.includes(progress.unit)) {
    errors.progress = 'unit_invalid';
    return;
  }
  const max = progress.unit === 'percent' ? 100 : MEDIA_LIMITS.PROGRESS_MAX;
  const currentOk = typeof progress.current === 'number' && progress.current >= 0 && progress.current <= max;
  const totalOk =
    progress.total === null ||
    (typeof progress.total === 'number' && progress.total > 0 && progress.total <= MEDIA_LIMITS.PROGRESS_MAX);

  if (!currentOk || !totalOk) {
    errors.progress = 'progress_invalid';
  } else if (progress.total !== null && progress.unit !== 'percent' && progress.current > progress.total) {
    errors.progress = 'progress_exceeds_total';
  }
}

export function validateMediaData(data) {
  const errors = {};
  validateMainFields(data, errors);
  validateDetails(data, errors);
  validateProgress(data.progress, errors);
  return errors;
}
