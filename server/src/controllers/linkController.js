import { MediaItem } from '../models/MediaItem.js';
import { httpError } from '../utils/httpError.js';
import { findOwnItem, withRelatedItems } from '../utils/ownership.js';
import { MEDIA_LIMITS } from '../utils/constants.js';

/**
 * Зв’язок ДВОСТОРОННІЙ: id кожного запису зберігається в relatedItems іншого, тому граф і обидві
 * сторінки завжди узгоджені.
 */

export async function addLink(req, res, next) {
  try {
    const item = await findOwnItem(req.params.id, req.user.id);
    // Чужий запис зв’язати не можна (404)
    const target = await findOwnItem(req.body.targetId, req.user.id);

    if (item.id === target.id) {
      return next(httpError(400, 'link_self', 'Не можна зв’язати запис із самим собою'));
    }
    if (item.relatedItems.length >= MEDIA_LIMITS.RELATED_MAX || target.relatedItems.length >= MEDIA_LIMITS.RELATED_MAX) {
      return next(httpError(400, 'links_limit', 'Забагато зв’язків'));
    }

    // $addToSet не створить дубліката при повторному зв’язку
    await MediaItem.updateOne({ _id: item._id }, { $addToSet: { relatedItems: target._id } });
    await MediaItem.updateOne({ _id: target._id }, { $addToSet: { relatedItems: item._id } });

    const updated = await MediaItem.findById(item._id);
    res.json({ item: await withRelatedItems(updated) });
  } catch (error) {
    next(error);
  }
}

export async function removeLink(req, res, next) {
  try {
    const item = await findOwnItem(req.params.id, req.user.id);
    const target = await findOwnItem(req.params.targetId, req.user.id);

    await MediaItem.updateOne({ _id: item._id }, { $pull: { relatedItems: target._id } });
    await MediaItem.updateOne({ _id: target._id }, { $pull: { relatedItems: item._id } });

    const updated = await MediaItem.findById(item._id);
    res.json({ item: await withRelatedItems(updated) });
  } catch (error) {
    next(error);
  }
}
