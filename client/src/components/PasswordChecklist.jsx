import { getPasswordRules } from '../utils/validation.js';
import { useSettings } from '../context/SettingsContext.jsx';
import { CheckIcon, CircleIcon } from './Icons.jsx';

function PasswordChecklist({ password }) {
  const { t } = useSettings();
  const rules = getPasswordRules(password);

  const items = [
    { key: 'length', label: t('auth.ruleLength'), done: rules.length },
    { key: 'upper', label: t('auth.ruleUpper'), done: rules.upper },
    { key: 'lower', label: t('auth.ruleLower'), done: rules.lower },
    { key: 'digit', label: t('auth.ruleDigit'), done: rules.digit },
  ];

  return (
    <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1" data-testid="password-checklist">
      {items.map((item) => (
        <li
          key={item.key}
          data-done={item.done}
          className={`flex items-center gap-1.5 text-xs transition-colors ${
            item.done ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-400'
          }`}
        >
          {item.done ? <CheckIcon className="h-3 w-3" /> : <CircleIcon className="h-3 w-3" />}
          {item.label}
        </li>
      ))}
    </ul>
  );
}

export default PasswordChecklist;
