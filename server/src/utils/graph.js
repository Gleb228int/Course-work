import { CATEGORIES } from './constants.js';
import { calculateProgress } from './progress.js';

export const CATEGORY_NODE_PREFIX = 'category:';

/**
 * Зв’язок зберігається в обох записах, тому без перевірки ребро потрапило б у граф двічі (A→B і B→A):
 * пару записуємо як «менший id | більший id» і перевіряємо за Set. Посилання на неіснуючі записи
 * пропускаються.
 */
export function buildGraph(items) {
  const nodes = [];
  const links = [];
  const existingIds = new Set(items.map((item) => String(item._id)));

  for (const category of CATEGORIES) {
    const count = items.filter((item) => item.category === category).length;
    if (count > 0) {
      nodes.push({ id: CATEGORY_NODE_PREFIX + category, type: 'category', category, count });
    }
  }

  for (const item of items) {
    nodes.push(toItemNode(item));
    links.push({ source: CATEGORY_NODE_PREFIX + item.category, target: String(item._id), type: 'category' });
  }

  const addedPairs = new Set();
  for (const item of items) {
    const ownId = String(item._id);
    for (const relatedId of item.relatedItems.map(String)) {
      if (!existingIds.has(relatedId)) continue; // висяче посилання – пропускаємо
      const pairKey = ownId < relatedId ? `${ownId}|${relatedId}` : `${relatedId}|${ownId}`;
      if (addedPairs.has(pairKey)) continue;
      addedPairs.add(pairKey);
      links.push({ source: ownId, target: relatedId, type: 'related' });
    }
  }

  return { nodes, links, stats: { items: items.length, related: addedPairs.size } };
}

function toItemNode(item) {
  const { percent } = calculateProgress(item.progress);
  return {
    id: String(item._id),
    type: 'item',
    title: item.title,
    category: item.category,
    status: item.status,
    rating: item.rating,
    posterUrl: item.posterUrl,
    progress: { current: item.progress.current, total: item.progress.total, unit: item.progress.unit, percent },
    relatedIds: item.relatedItems.map(String),
  };
}
