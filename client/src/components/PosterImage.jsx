import { useState } from 'react';
import { CATEGORY_BY_KEY } from '../constants/media.js';
import { useSettings } from '../context/SettingsContext.jsx';

/** Якщо зображення немає або посилання бите – показується заглушка з першою літерою назви. */
function PosterImage({ url, title, category, size = 'md', className = '' }) {
  const { t } = useSettings();
  // Адреса зображення, що не завантажилося. Порівнюємо з поточним url: якщо користувач
  // ввів інше посилання, помилка «скидається» сама, без додаткового useEffect.
  const [failedUrl, setFailedUrl] = useState(null);

  if (url && url !== failedUrl) {
    return (
      <img
        src={url}
        alt={title}
        loading="lazy"
        onError={() => setFailedUrl(url)}
        className={`object-cover ${className}`}
      />
    );
  }

  const gradient = CATEGORY_BY_KEY[category]?.gradient || 'from-zinc-500 to-zinc-700';
  const letter = title.trim().charAt(0).toUpperCase() || '?';
  const letterSize = { sm: 'text-xl', md: 'text-5xl', lg: 'text-6xl' }[size];
  const ringSize = { sm: 'h-10 w-10', md: 'h-28 w-28', lg: 'h-32 w-32' }[size];

  return (
    <div
      role="img"
      aria-label={title}
      className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br ${gradient} ${className}`}
    >
      <span className={`absolute rounded-full border border-white/20 ${ringSize}`} />
      <span className={`absolute rounded-full border border-white/10 ${ringSize} scale-150`} />
      <span className={`relative font-serif text-white/85 ${letterSize}`}>{letter}</span>
      {size !== 'sm' && (
        <span className="absolute bottom-3 left-3 text-[10px] font-semibold uppercase tracking-widest text-white/60">
          {t(`category.${category}`)}
        </span>
      )}
    </div>
  );
}

export default PosterImage;
