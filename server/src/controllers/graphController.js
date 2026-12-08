import { MediaItem } from '../models/MediaItem.js';
import { buildGraph } from '../utils/graph.js';

/** Граф будується «на льоту» з актуальних записів, окремо в БД не зберігається. */
export async function getGraph(req, res, next) {
  try {
    // lean() повертає звичайні об’єкти замість документів Mongoose – швидше; беремо лише поля, потрібні
    // графу
    const items = await MediaItem.find({ userId: req.user.id })
      .select('title category status rating posterUrl progress relatedItems')
      .sort({ createdAt: 1 })
      .lean();

    res.json(buildGraph(items));
  } catch (error) {
    next(error);
  }
}
