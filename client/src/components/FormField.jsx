import { useState } from 'react';
import { InfoIcon, EyeIcon, EyeOffIcon, CheckIcon } from './Icons.jsx';
import { useSettings } from '../context/SettingsContext.jsx';

function FieldHint({ text }) {
  return (
    <span className="relative opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
      <span className="peer cursor-help text-zinc-400" tabIndex={-1}>
        <InfoIcon className="h-3.5 w-3.5" />
      </span>
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 w-56 -translate-x-1/2 rounded-md bg-zinc-900 px-2.5 py-1.5 text-xs text-white opacity-0 shadow-lg transition-opacity peer-hover:opacity-100 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {text}
      </span>
    </span>
  );
}

function FieldIcons({ id, showCheck, isPassword, isPasswordVisible, onTogglePassword }) {
  const { t } = useSettings();
  return (
    <div className="absolute inset-y-0 right-2 flex items-center gap-1">
      {showCheck && (
        <span className="text-emerald-600" data-testid={`${id}-valid`}>
          <CheckIcon className="h-4 w-4" />
        </span>
      )}
      {isPassword && (
        <button
          type="button"
          onClick={onTogglePassword}
          aria-label={isPasswordVisible ? t('auth.hidePassword') : t('auth.showPassword')}
          className="rounded p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
        >
          {isPasswordVisible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      )}
    </div>
  );
}

function getInputClasses(isPassword, isValid, error) {
  let paddingRight = '';
  if (isPassword) paddingRight = 'pr-16';
  else if (isValid) paddingRight = 'pr-9';

  const border = error
    ? 'border-red-500 focus:border-red-500'
    : 'border-zinc-300 focus:border-zinc-900 dark:border-zinc-700 dark:focus:border-zinc-300';
  return `w-full rounded-lg border bg-white px-3 py-2.5 text-sm outline-none transition-colors placeholder:text-zinc-400 dark:bg-zinc-900 ${paddingRight} ${border}`;
}

function FormField({ id, label, type = 'text', value, onChange, onBlur, error, isValid, hint, placeholder, autoComplete, children, as = 'input', inputProps = {} }) {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  // Tag – це 'input' або 'textarea': JSX дозволяє обрати тег через змінну з великої літери
  const Tag = as;
  const isPassword = type === 'password';
  const errorId = `${id}-error`;

  return (
    <div className="group">
      <div className="mb-1.5 flex items-center gap-1.5">
        <label htmlFor={id} className="text-sm font-medium text-zinc-800 dark:text-zinc-200">{label}</label>
        {hint && <FieldHint text={hint} />}
      </div>

      <div className="relative">
        <Tag
          id={id}
          name={id}
          type={as === 'input' ? (isPassword && isPasswordVisible ? 'text' : type) : undefined}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={error ? errorId : undefined}
          className={getInputClasses(isPassword, isValid, error)}
          {...inputProps}
        />
        <FieldIcons
          id={id}
          showCheck={isValid && !error}
          isPassword={isPassword}
          isPasswordVisible={isPasswordVisible}
          onTogglePassword={() => setIsPasswordVisible(!isPasswordVisible)}
        />
      </div>

      {error && <p id={errorId} className="mt-1.5 text-xs text-red-600 dark:text-red-400">{error}</p>}
      {children}
    </div>
  );
}

export default FormField;
