import mongoose from 'mongoose';
import {
  CATEGORIES,
  STATUSES,
  PROGRESS_UNITS,
  MEDIA_LIMITS,
  RATING_MIN,
  RATING_MAX,
} from '../utils/constants.js';
import { calculateProgress } from '../utils/progress.js';

/** За userId сервер фільтрує ВСІ запити – це забезпечує ізоляцію даних. */
const mediaItemSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: MEDIA_LIMITS.TITLE_MAX },
    category: { type: String, required: true, enum: CATEGORIES },
    status: { type: String, enum: STATUSES, default: 'planned' },
    rating: { type: Number, min: RATING_MIN, max: RATING_MAX, default: null },

    creator: { type: String, trim: true, maxlength: MEDIA_LIMITS.CREATOR_MAX, default: '' },
    year: { type: Number, min: MEDIA_LIMITS.YEAR_MIN, max: MEDIA_LIMITS.YEAR_MAX, default: null },
    season: { type: Number, min: 1, max: MEDIA_LIMITS.SEASON_MAX, default: null },
    genres: { type: [String], default: [] },
    description: { type: String, trim: true, maxlength: MEDIA_LIMITS.DESCRIPTION_MAX, default: '' },
    posterUrl: { type: String, default: '' },
    startDate: { type: Date, default: null },

    // Зв’язок двосторонній: якщо A пов’язаний з B, то й B зберігає A.
    relatedItems: [{ type: mongoose.Schema.Types.ObjectId, ref: 'MediaItem' }],

    progress: {
      current: { type: Number, min: 0, default: 0 },
      total: { type: Number, min: 0, default: null },
      unit: { type: String, enum: PROGRESS_UNITS, default: 'episodes' },
    },
  },
  { timestamps: true },
);

/** Під час надсилання клієнту додаємо обчислені на сервері відсоток і залишок (клієнт їх не рахує). */
// Це перетворення застосовується і до підвантажених (populate) пов’язаних записів, у яких лише 4 поля,
// тому кожне поле перевіряємо на наявність.
mediaItemSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    if (ret.userId) {
      ret.userId = ret.userId.toString();
    }

    if (ret.progress) {
      const { percent, remaining } = calculateProgress(ret.progress);
      ret.progress.percent = percent;
      ret.progress.remaining = remaining;
    }

    if (ret.relatedItems) {
      ret.relatedItems = ret.relatedItems.map(formatRelatedItem);
    }
    return ret;
  },
});

function formatRelatedItem(related) {
  if (related && related.title !== undefined) {
    return {
      id: String(related.id ?? related._id),
      title: related.title,
      category: related.category,
      status: related.status,
      posterUrl: related.posterUrl,
    };
  }
  return String(related);
}

export const MediaItem = mongoose.model('MediaItem', mediaItemSchema);
