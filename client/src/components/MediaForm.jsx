import { Link } from 'react-router-dom';
import { useSettings } from '../context/SettingsContext.jsx';
import { useMediaForm } from '../hooks/useMediaForm.js';
import { CATEGORIES, STATUSES, PROGRESS_UNITS, MEDIA_LIMITS } from '../constants/media.js';
import FormField from './FormField.jsx';
import RatingPicker from './RatingPicker.jsx';
import PosterInput from './PosterInput.jsx';
import Spinner from './Spinner.jsx';

const SELECT_CLASS =
  'w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-300';

function SelectField({ id, label, value, onChange, options }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-zinc-800 dark:text-zinc-200">{label}</label>
      <select id={id} name={id} value={value} onChange={onChange} className={SELECT_CLASS}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </div>
  );
}

function CategoryPicker({ value, onChange }) {
  const { t } = useSettings();
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-zinc-800 dark:text-zinc-200">{t('media.category')}</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {CATEGORIES.map((category) => {
          const isActive = category.key === value;
          return (
            <button
              key={category.key}
              type="button"
              onClick={() => onChange(category.key)}
              aria-pressed={isActive}
              style={isActive ? { backgroundColor: category.color, borderColor: category.color } : undefined}
              className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                isActive ? 'text-white' : 'border-zinc-300 hover:border-zinc-900 dark:border-zinc-700 dark:hover:border-zinc-300'
              }`}
            >
              {t(`category.${category.key}`)}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Для відсотків поле «Усього» приховане: обсяг завжди 100. */
function ProgressFields({ form }) {
  const { t } = useSettings();
  const { values } = form;
  const isPercent = values.progressUnit === 'percent';
  const unitOptions = PROGRESS_UNITS.map((unit) => ({ value: unit, label: t(`unitName.${unit}`) }));
  const numberProps = { inputMode: 'decimal', min: 0 };

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-zinc-800 dark:text-zinc-200">{t('media.progress')}</legend>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 [&>*:last-child]:col-span-2 sm:[&>*:last-child]:col-span-1">
        <FormField id="progressCurrent" type="number" label={t('media.progressCurrent')} value={values.progressCurrent} onChange={form.handleChange} onBlur={form.handleBlur} inputProps={numberProps} />
        {!isPercent && (
          <FormField id="progressTotal" type="number" label={t('media.progressTotal')} value={values.progressTotal} onChange={form.handleChange} onBlur={form.handleBlur} inputProps={numberProps} />
        )}
        <SelectField id="progressUnit" label={t('media.progressUnit')} value={values.progressUnit} onChange={form.handleChange} options={unitOptions} />
      </div>
      {form.getFieldError('progress') ? (
        <p className="text-xs text-red-600 dark:text-red-400">{form.getFieldError('progress')}</p>
      ) : (
        !isPercent && <p className="text-xs text-zinc-500">{t('media.progressTotalHint')}</p>
      )}
    </fieldset>
  );
}

function MediaForm({ existingItem = null }) {
  const { t } = useSettings();
  const form = useMediaForm(existingItem);
  const { values } = form;
  const field = (name) => textFieldProps(form, name);

  return (
    <form onSubmit={form.handleSubmit} noValidate className="space-y-6 rounded-2xl border border-zinc-200 bg-white p-5 sm:p-8 dark:border-zinc-800 dark:bg-zinc-900">
      <FormField {...field('title')} label={t('media.title')} placeholder={t('media.titlePlaceholder')} inputProps={{ maxLength: MEDIA_LIMITS.TITLE_MAX }} />
      <CategoryPicker value={values.category} onChange={form.setCategory} />
      <DetailFields form={form} />
      <RatingPicker value={values.rating} onChange={(rating) => form.setField('rating', rating)} />
      <ProgressFields form={form} />

      <FormField {...field('description')} as="textarea" label={t('media.description')} placeholder={t('media.descriptionPlaceholder')} inputProps={{ rows: 4 }}>
        <p className="mt-1 text-right text-xs text-zinc-400">
          {t('media.chars', { count: values.description.length, max: MEDIA_LIMITS.DESCRIPTION_MAX })}
        </p>
      </FormField>

      <PosterInput
        value={values.posterUrl}
        onChange={(url) => form.setField('posterUrl', url)}
        title={values.title}
        category={values.category}
        error={form.getFieldError('posterUrl')}
        isUploading={form.isUploading}
        setIsUploading={form.setIsUploading}
      />

      <FormActions form={form} cancelLink={existingItem ? `/media/${existingItem.id}` : '/'} />
    </form>
  );
}

function textFieldProps(form, name) {
  return {
    id: name,
    value: form.values[name],
    onChange: form.handleChange,
    onBlur: form.handleBlur,
    error: form.getFieldError(name),
  };
}

function DetailFields({ form }) {
  const { t } = useSettings();
  const field = (name) => textFieldProps(form, name);
  const statusOptions = STATUSES.map((status) => ({ value: status.key, label: t(`status.${status.key}`) }));

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <SelectField id="status" label={t('media.status')} value={form.values.status} onChange={form.handleChange} options={statusOptions} />
      <FormField {...field('creator')} label={t('media.creator')} placeholder={t('media.creatorPlaceholder')} />
      <FormField {...field('year')} type="number" label={t('media.year')} inputProps={{ min: MEDIA_LIMITS.YEAR_MIN, max: MEDIA_LIMITS.YEAR_MAX }} />
      {form.values.category === 'series' && (
        <FormField {...field('season')} type="number" label={t('media.season')} inputProps={{ min: 1, max: MEDIA_LIMITS.SEASON_MAX }} />
      )}
      <FormField {...field('startDate')} type="date" label={t('media.startDate')} />
      <FormField {...field('genres')} label={t('media.genres')} placeholder={t('media.genresPlaceholder')} hint={t('media.genresHint')} />
    </div>
  );
}

function FormActions({ form, cancelLink }) {
  const { t } = useSettings();
  return (
    <div className="flex flex-col-reverse gap-2 border-t border-zinc-200 pt-6 sm:flex-row sm:justify-end dark:border-zinc-800">
      <Link to={cancelLink} className="rounded-lg border border-zinc-300 px-4 py-2.5 text-center text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800">
        {t('media.cancel')}
      </Link>
      <button
        type="submit"
        disabled={!form.isFormValid || form.isSubmitting || form.isUploading}
        className="btn-primary flex items-center justify-center gap-2 px-5 py-2.5 text-sm"
      >
        {form.isSubmitting && <Spinner className="h-4 w-4" />}
        {form.isEdit ? t('media.save') : t('media.create')}
      </button>
    </div>
  );
}

export default MediaForm;
