export function getInitials(name) {
  const words = name.trim().split(/\s+/);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase();
}

export function formatProgress(progress, t) {
  const unit = t(`unit.${progress.unit}`);
  if (progress.unit === 'percent') return `${progress.current} %`;
  if (progress.total === null) return `${progress.current} ${unit}`;
  return `${progress.current} / ${progress.total} ${unit}`;
}

export function formatDate(isoDate, language) {
  return new Date(isoDate).toLocaleDateString(getLocale(language), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export function formatDateTime(isoDate, language) {
  return new Date(isoDate).toLocaleString(getLocale(language), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getLocale(language) {
  return language === 'uk' ? 'uk-UA' : 'en-US';
}

export function formatLongDate(date, language) {
  const text = date.toLocaleDateString(getLocale(language), { weekday: 'long', day: 'numeric', month: 'long' });
  // Великою лише першу літеру: CSS capitalize зробив би великими всі слова («21 Листопада»).
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function getGreetingKey(hour) {
  if (hour >= 5 && hour < 12) return 'dashboard.greetingMorning';
  if (hour >= 12 && hour < 18) return 'dashboard.greetingAfternoon';
  if (hour >= 18 && hour < 23) return 'dashboard.greetingEvening';
  return 'dashboard.greetingNight';
}

const TIME_UNITS = [
  { unit: 'year', ms: 365 * 24 * 60 * 60 * 1000 },
  { unit: 'month', ms: 30 * 24 * 60 * 60 * 1000 },
  { unit: 'week', ms: 7 * 24 * 60 * 60 * 1000 },
  { unit: 'day', ms: 24 * 60 * 60 * 1000 },
  { unit: 'hour', ms: 60 * 60 * 1000 },
  { unit: 'minute', ms: 60 * 1000 },
];

/** Intl.RelativeTimeFormat сам знає правила мови, включно з відмінками. */
export function formatRelativeTime(isoDate, language, now = new Date()) {
  const formatter = new Intl.RelativeTimeFormat(getLocale(language), { numeric: 'auto' });
  const difference = new Date(isoDate).getTime() - now.getTime();

  for (const { unit, ms } of TIME_UNITS) {
    if (Math.abs(difference) >= ms) {
      return formatter.format(Math.round(difference / ms), unit);
    }
  }
  return formatter.format(0, 'second');
}
