import { MEDIA_LIMITS, DEFAULT_PROGRESS_UNIT } from '../constants/media.js';

/**
 * У формі всі значення – рядки (так працюють <input>), а сервер очікує числа і null: itemToForm /
 * formToPayload перетворюють у обидва боки.
 */

export const EMPTY_MEDIA_FORM = {
  title: '',
  category: 'games',
  status: 'planned',
  rating: null,
  creator: '',
  year: '',
  season: '',
  genres: '',
  description: '',
  posterUrl: '',
  startDate: '',
  progressCurrent: '0',
  progressTotal: '',
  progressUnit: DEFAULT_PROGRESS_UNIT.games,
};

function numberToField(value) {
  return value === null || value === undefined ? '' : String(value);
}

/** Нечислове введення дає NaN – його зловить перевірка. */
function fieldToNumber(value) {
  return value.trim() === '' ? null : Number(value);
}

export function itemToForm(item) {
  return {
    title: item.title,
    category: item.category,
    status: item.status,
    rating: item.rating,
    creator: item.creator || '',
    year: numberToField(item.year),
    season: numberToField(item.season),
    genres: item.genres.join(', '),
    description: item.description || '',
    posterUrl: item.posterUrl || '',
    startDate: item.startDate ? item.startDate.slice(0, 10) : '',
    progressCurrent: numberToField(item.progress.current),
    progressTotal: numberToField(item.progress.total),
    progressUnit: item.progress.unit,
  };
}

export function formToPayload(values) {
  return {
    title: values.title.trim(),
    category: values.category,
    status: values.status,
    rating: values.rating,
    creator: values.creator.trim(),
    year: fieldToNumber(values.year),
    season: values.category === 'series' ? fieldToNumber(values.season) : null,
    genres: values.genres.split(',').map((genre) => genre.trim()).filter(Boolean),
    description: values.description.trim(),
    posterUrl: values.posterUrl.trim(),
    startDate: values.startDate || null,
    progress: {
      current: fieldToNumber(values.progressCurrent) ?? 0,
      total: values.progressUnit === 'percent' ? null : fieldToNumber(values.progressTotal),
      unit: values.progressUnit,
    },
  };
}

function isOptionalIntInRange(value, min, max) {
  return value === null || (Number.isInteger(value) && value >= min && value <= max);
}

function validateProgress(progress) {
  const { current, total, unit } = progress;
  const maxCurrent = unit === 'percent' ? 100 : MEDIA_LIMITS.PROGRESS_MAX;
  if (Number.isNaN(current) || current < 0 || current > maxCurrent) return 'progress_invalid';
  if (total !== null && (Number.isNaN(total) || total <= 0 || total > MEDIA_LIMITS.PROGRESS_MAX)) return 'progress_invalid';
  if (total !== null && current > total) return 'progress_exceeds_total';
  return null;
}

export function validateMediaForm(values) {
  const data = formToPayload(values);
  const errors = {};

  if (data.title === '') errors.title = 'title_required';
  else if (data.title.length > MEDIA_LIMITS.TITLE_MAX) errors.title = 'title_too_long';

  if (data.creator.length > MEDIA_LIMITS.CREATOR_MAX) errors.creator = 'creator_too_long';
  if (data.description.length > MEDIA_LIMITS.DESCRIPTION_MAX) errors.description = 'description_too_long';
  if (!isOptionalIntInRange(data.year, MEDIA_LIMITS.YEAR_MIN, MEDIA_LIMITS.YEAR_MAX)) errors.year = 'year_invalid';
  if (!isOptionalIntInRange(data.season, 1, MEDIA_LIMITS.SEASON_MAX)) errors.season = 'season_invalid';

  const tooManyGenres = data.genres.length > MEDIA_LIMITS.GENRES_MAX_COUNT;
  if (tooManyGenres || data.genres.some((g) => g.length > MEDIA_LIMITS.GENRE_MAX)) errors.genres = 'genres_invalid';

  const posterOk = data.posterUrl === '' || data.posterUrl.startsWith('/uploads/') || /^https?:\/\/\S+$/.test(data.posterUrl);
  if (!posterOk) errors.posterUrl = 'poster_url_invalid';

  const progressError = validateProgress(data.progress);
  if (progressError) errors.progress = progressError;

  return errors;
}
