import { useState } from 'react';
import { getInitials } from '../utils/format.js';

function Avatar({ user, className = 'h-9 w-9 text-xs' }) {
  const [failedUrl, setFailedUrl] = useState(null);
  const url = user.avatarUrl;

  if (url && url !== failedUrl) {
    return <img src={url} alt={user.username} onError={() => setFailedUrl(url)} className={`shrink-0 rounded-full object-cover ${className}`} />;
  }
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full bg-zinc-200 font-semibold text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200 ${className}`}>
      {getInitials(user.username)}
    </span>
  );
}

export default Avatar;
