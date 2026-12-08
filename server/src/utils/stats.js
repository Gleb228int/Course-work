import mongoose from 'mongoose';
import { MediaItem } from '../models/MediaItem.js';
import { CATEGORIES, STATUSES } from './constants.js';

function groupsToObject(groups, keys) {
  const result = {};
  for (const key of keys) {
    result[key] = 0;
  }
  for (const group of groups) {
    result[group._id] = group.count;
  }
  return result;
}

function percentOf(part, total) {
  return total === 0 ? 0 : Math.round((part / total) * 100);
}

/** Агрегація MongoDB ($match + $group) рахує все в базі, і в застосунок приходять лише готові числа. */
export async function calculateLibraryStats(userId) {
  // В агрегації Mongoose НЕ приводить рядок до ObjectId автоматично (на відміну від find)
  const ownerId = new mongoose.Types.ObjectId(userId);

  const statusGroups = await MediaItem.aggregate([
    { $match: { userId: ownerId } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);
  const categoryGroups = await MediaItem.aggregate([
    { $match: { userId: ownerId } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const addedThisMonth = await MediaItem.countDocuments({ userId: ownerId, createdAt: { $gte: monthStart } });

  const byStatus = groupsToObject(statusGroups, STATUSES);
  const byCategory = groupsToObject(categoryGroups, CATEGORIES);
  let total = 0;
  for (const status of STATUSES) {
    total += byStatus[status];
  }

  return {
    total,
    addedThisMonth,
    byStatus,
    byCategory,
    percentInProgress: percentOf(byStatus.in_progress, total),
    percentCompleted: percentOf(byStatus.completed, total),
  };
}
