import { MediaItem } from '../models/MediaItem.js';
import { JournalNote } from '../models/JournalNote.js';
import { httpError } from '../utils/httpError.js';
import { pickMediaFields, validateMediaData } from '../utils/mediaValidators.js';
import { applyProgressRules } from '../utils/progress.js';
import { deleteUploadedFile } from '../utils/files.js';
import { findOwnItem, withRelatedItems } from '../utils/ownership.js';
import { CATEGORIES, STATUSES, MEDIA_SORT_OPTIONS, LIST_LIMIT_MAX, MEDIA_LIMITS } from '../utils/constants.js';
import { calculateLibraryStats } from '../utils/stats.js';

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listMedia(req, res, next) {
  try {
    const filter = { userId: req.user.id };

    const { category, status, search, sort, limit } = req.query;
    if (CATEGORIES.includes(category)) filter.category = category;
    if (STATUSES.includes(status)) filter.status = status;
    if (typeof search === 'string' && search.trim() !== '') {
      filter.title = { $regex: escapeRegex(search.trim()), $options: 'i' };
    }

    const sortRule = MEDIA_SORT_OPTIONS[sort] || MEDIA_SORT_OPTIONS.recent;
    let query = MediaItem.find(filter).sort(sortRule);

    const limitNumber = Number(limit);
    if (Number.isInteger(limitNumber) && limitNumber >= 1 && limitNumber <= LIST_LIMIT_MAX) {
      query = query.limit(limitNumber);
    }

    const items = await query;
    res.json({ items });
  } catch (error) {
    next(error);
  }
}

export async function getMediaStats(req, res, next) {
  try {
    const stats = await calculateLibraryStats(req.user.id);
    res.json({ stats });
  } catch (error) {
    next(error);
  }
}

export async function getMedia(req, res, next) {
  try {
    const item = await findOwnItem(req.params.id, req.user.id);
    res.json({ item: await withRelatedItems(item) });
  } catch (error) {
    next(error);
  }
}

export async function createMedia(req, res, next) {
  try {
    const data = pickMediaFields(req.body);
    const errors = validateMediaData(data);
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ code: 'validation_error', message: 'Некоректні дані', errors });
    }

    const { status, progress } = applyProgressRules(data);
    // userId береться з токена, а не із запиту
    const item = await MediaItem.create({ ...data, status, progress, userId: req.user.id });
    res.status(201).json({ item });
  } catch (error) {
    next(error);
  }
}

export async function updateMedia(req, res, next) {
  try {
    const item = await findOwnItem(req.params.id, req.user.id);

    const data = pickMediaFields(req.body);
    const errors = validateMediaData(data);
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ code: 'validation_error', message: 'Некоректні дані', errors });
    }

    const oldPosterUrl = item.posterUrl;
    const { status, progress } = applyProgressRules(data, item.status);
    item.set({ ...data, status, progress });
    await item.save();

    if (oldPosterUrl !== item.posterUrl) {
      await deleteUploadedFile(oldPosterUrl);
    }
    res.json({ item: await withRelatedItems(item) });
  } catch (error) {
    next(error);
  }
}

/**
 * Решта полів береться з поточного запису, правила статусу і прогресу застосовуються як під час
 * повного збереження.
 */
export async function patchMedia(req, res, next) {
  try {
    const item = await findOwnItem(req.params.id, req.user.id);

    const merged = item.toObject();
    if ('status' in req.body) merged.status = req.body.status;
    if ('rating' in req.body) merged.rating = req.body.rating;

    const data = pickMediaFields(merged);
    const errors = validateMediaData(data);
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ code: 'validation_error', message: 'Некоректні дані', errors });
    }

    const { status, progress } = applyProgressRules(data, item.status);
    item.set({ status, rating: data.rating, progress });
    await item.save();
    res.json({ item: await withRelatedItems(item) });
  } catch (error) {
    next(error);
  }
}

function getProgressLimit(progress) {
  if (progress.unit === 'percent') return 100;
  return progress.total ?? Infinity;
}

export async function changeProgress(req, res, next) {
  try {
    const item = await findOwnItem(req.params.id, req.user.id);
    const delta = req.body.delta;
    if (!Number.isInteger(delta) || delta === 0 || Math.abs(delta) > MEDIA_LIMITS.PROGRESS_DELTA_MAX) {
      return next(httpError(400, 'delta_invalid', 'delta – ненульове ціле число'));
    }

    const progress = { ...item.toObject().progress };
    const newValue = progress.current + delta;
    progress.current = Math.min(Math.max(newValue, 0), getProgressLimit(progress));

    const result = applyProgressRules({ status: item.status, progress }, item.status);
    item.set({ status: result.status, progress: result.progress });
    await item.save();
    res.json({ item: await withRelatedItems(item) });
  } catch (error) {
    next(error);
  }
}

export async function deleteMedia(req, res, next) {
  try {
    const item = await findOwnItem(req.params.id, req.user.id);
    await item.deleteOne();

    // Прибираємо «хвости»: нотатки запису і посилання на нього в relatedItems інших записів
    await JournalNote.deleteMany({ mediaId: item._id, userId: req.user.id });
    await MediaItem.updateMany({ userId: req.user.id, relatedItems: item._id }, { $pull: { relatedItems: item._id } });
    await deleteUploadedFile(item.posterUrl);

    res.status(204).end();
  } catch (error) {
    next(error);
  }
}

export async function uploadPoster(req, res, next) {
  if (!req.file) {
    return next(httpError(400, 'file_required', 'Файл не передано'));
  }
  res.status(201).json({ url: `/uploads/posters/${req.file.filename}` });
}
