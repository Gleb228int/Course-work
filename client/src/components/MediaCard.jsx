import { Link } from 'react-router-dom';
import PosterImage from './PosterImage.jsx';
import ProgressBar from './ProgressBar.jsx';
import { CategoryBadge, StatusBadge } from './Badges.jsx';
import { StarIcon } from './Icons.jsx';

function MediaCard({ item }) {
  return (
    <Link
      to={`/media/${item.id}`}
      data-testid="media-card"
      className="group flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white transition-all hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-zinc-900 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <PosterImage url={item.posterUrl} title={item.title} category={item.category} className="aspect-[3/2] w-full" />

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-center justify-between">
          <CategoryBadge category={item.category} />
          {item.rating !== null && (
            <span className="flex items-center gap-1 text-xs font-medium text-zinc-700 dark:text-zinc-300">
              <StarIcon className="h-3 w-3" /> {item.rating}/10
            </span>
          )}
        </div>

        <h3 className="line-clamp-2 font-semibold leading-snug group-hover:underline">{item.title}</h3>

        <div>
          <StatusBadge status={item.status} />
        </div>

        <div className="mt-auto">
          <ProgressBar progress={item.progress} />
        </div>
      </div>
    </Link>
  );
}

export default MediaCard;
