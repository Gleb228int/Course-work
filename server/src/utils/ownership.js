import mongoose from 'mongoose';
import { MediaItem } from '../models/MediaItem.js';
import { httpError } from './httpError.js';

/**
 * Чужий і неіснуючий запис дають однакову відповідь 404 – так не можна дізнатися, чи існує запис в
 * іншого користувача.
 */
export async function findOwnItem(id, userId) {
  if (!mongoose.isValidObjectId(id)) {
    throw httpError(404, 'media_not_found', 'Запис не знайдено');
  }
  const item = await MediaItem.findOne({ _id: id, userId });
  if (!item) {
    throw httpError(404, 'media_not_found', 'Запис не знайдено');
  }
  return item;
}

/** Mongoose підставляє документи за id з relatedItems; видалені записи populate просто пропускає. */
export function withRelatedItems(item) {
  return item.populate('relatedItems', 'title category status posterUrl');
}
