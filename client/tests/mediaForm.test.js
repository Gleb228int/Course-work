import { describe, it, expect } from 'vitest';
import { EMPTY_MEDIA_FORM, formToPayload, itemToForm, validateMediaForm } from '../src/utils/mediaForm.js';
import { formatProgress, formatRelativeTime, getGreetingKey, formatLongDate } from '../src/utils/format.js';
import { translations } from '../src/i18n/translations.js';

const form = (overrides) => ({ ...EMPTY_MEDIA_FORM, title: 'Shōgun', ...overrides });

describe('formToPayload / itemToForm', () => {
  it('перетворює рядки форми на числа, null і масив жанрів', () => {
    const payload = formToPayload(
      form({ category: 'series', year: '2024', season: '1', genres: 'Drama, History , ', progressCurrent: '4', progressTotal: '12', progressUnit: 'episodes' }),
    );
    expect(payload).toMatchObject({
      year: 2024,
      season: 1,
      genres: ['Drama', 'History'],
      startDate: null,
      progress: { current: 4, total: 12, unit: 'episodes' },
    });
  });

  it('сезон надсилається лише для серіалів; для відсотків total = null', () => {
    const payload = formToPayload(form({ category: 'games', season: '3', progressUnit: 'percent', progressTotal: '50' }));
    expect(payload.season).toBeNull();
    expect(payload.progress.total).toBeNull();
  });

  it('itemToForm і formToPayload – взаємно обернені перетворення', () => {
    const item = {
      id: '1', title: 'Dune', category: 'books', status: 'in_progress', rating: 8, creator: 'Herbert', year: 1965,
      season: null, genres: ['Sci-fi'], description: 'Arrakis', posterUrl: '', startDate: '2024-05-18T00:00:00.000Z',
      progress: { current: 120, total: 600, unit: 'pages', percent: 20, remaining: 480 },
    };
    const payload = formToPayload(itemToForm(item));
    expect(payload).toMatchObject({ title: 'Dune', rating: 8, year: 1965, startDate: '2024-05-18', progress: { current: 120, total: 600, unit: 'pages' } });
  });
});

describe('validateMediaForm', () => {
  it('мінімальна форма (лише назва) коректна', () => {
    expect(validateMediaForm(form())).toEqual({});
  });

  it('знаходить помилки в усіх полях', () => {
    const errors = validateMediaForm(
      form({ title: ' ', year: '99', category: 'series', season: '0', genres: 'x'.repeat(41), posterUrl: 'ftp://a', progressCurrent: '-1' }),
    );
    expect(errors).toEqual({
      title: 'title_required',
      year: 'year_invalid',
      season: 'season_invalid',
      genres: 'genres_invalid',
      posterUrl: 'poster_url_invalid',
      progress: 'progress_invalid',
    });
  });

  it('пройдено більше, ніж усього -> progress_exceeds_total; нечислове введення -> progress_invalid', () => {
    expect(validateMediaForm(form({ progressCurrent: '13', progressTotal: '12' })).progress).toBe('progress_exceeds_total');
    expect(validateMediaForm(form({ progressCurrent: 'abc' })).progress).toBe('progress_invalid');
  });

  it('відсотки обмежені сотнею', () => {
    expect(validateMediaForm(form({ progressUnit: 'percent', progressCurrent: '101' })).progress).toBe('progress_invalid');
  });
});

describe('formatProgress', () => {
  const t = (key) => translations.uk[key];
  it('форматує підпис для різних випадків', () => {
    expect(formatProgress({ current: 4, total: 12, unit: 'episodes' }, t)).toBe('4 / 12 сер.');
    expect(formatProgress({ current: 42, total: null, unit: 'hours' }, t)).toBe('42 год');
    expect(formatProgress({ current: 75, total: null, unit: 'percent' }, t)).toBe('75 %');
  });
});

describe('getGreetingKey', () => {
  it('обирає привітання за годиною', () => {
    expect(getGreetingKey(5)).toBe('dashboard.greetingMorning');
    expect(getGreetingKey(11)).toBe('dashboard.greetingMorning');
    expect(getGreetingKey(12)).toBe('dashboard.greetingAfternoon');
    expect(getGreetingKey(18)).toBe('dashboard.greetingEvening');
    expect(getGreetingKey(23)).toBe('dashboard.greetingNight');
    expect(getGreetingKey(2)).toBe('dashboard.greetingNight');
  });
});

describe('formatLongDate', () => {
  it('велика лише перша літера, місяць українською – з малої', () => {
    const date = new Date(2026, 10, 21);
    expect(formatLongDate(date, 'uk')).toBe('Субота, 21 листопада');
    expect(formatLongDate(date, 'en')).toBe('Saturday, November 21');
  });
});

describe('formatRelativeTime', () => {
  const now = new Date('2026-11-21T12:00:00Z');
  it('форматує минулий час двома мовами', () => {
    expect(formatRelativeTime('2026-11-19T12:00:00Z', 'uk', now)).toBe('позавчора');
    expect(formatRelativeTime('2026-11-18T12:00:00Z', 'en', now)).toBe('3 days ago');
    expect(formatRelativeTime('2026-11-21T09:00:00Z', 'en', now)).toBe('3 hours ago');
    expect(formatRelativeTime('2026-11-21T11:59:50Z', 'en', now)).toBe('now');
  });
});
