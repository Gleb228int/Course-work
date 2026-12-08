import { useSettings } from '../context/SettingsContext.jsx';
import { MEDIA_LIMITS } from '../constants/media.js';

const RATING_VALUES = [];
for (let value = MEDIA_LIMITS.RATING_MIN; value <= MEDIA_LIMITS.RATING_MAX; value++) {
  RATING_VALUES.push(value);
}

function RatingPicker({ value, onChange, label }) {
  const { t } = useSettings();

  function handleClick(rating) {
    onChange(rating === value ? null : rating);
  }

  return (
    <fieldset className="max-w-sm">
      <div className="mb-1.5 flex items-center justify-between">
        <legend className="text-sm font-medium text-zinc-800 dark:text-zinc-200">{label || t('media.rating')}</legend>
        <span className="text-sm text-zinc-500" data-testid="rating-value">
          {value === null ? t('media.ratingNone') : `${value}/10`}
        </span>
      </div>

      <div className="grid grid-cols-10 gap-1">
        {RATING_VALUES.map((rating) => {
          const isFilled = value !== null && rating <= value;
          return (
            <button
              key={rating}
              type="button"
              onClick={() => handleClick(rating)}
              aria-pressed={rating === value}
              aria-label={`${t('media.rating')} ${rating}`}
              className={`h-8 rounded-md border text-xs font-semibold transition-colors ${
                isFilled
                  ? 'border-accent bg-accent text-accent-fg'
                  : 'border-zinc-300 text-zinc-500 hover:border-zinc-900 hover:text-zinc-900 dark:border-zinc-700 dark:hover:border-zinc-300 dark:hover:text-zinc-100'
              }`}
            >
              {rating}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export default RatingPicker;
