/**
 * force-graph після першого малювання замінює в ребрах рядки-id на об’єкти вузлів і дописує вузлам x,
 * y. Тому id беремо через getEndId, а фільтр повертає ТІ САМІ об’єкти вузлів – інакше граф втратить
 * координати.
 */

export function getEndId(end) {
  return typeof end === 'object' ? end.id : end;
}

/**
 * Ребро видиме, лише якщо видимі обидва його кінці – інакше бібліотека видасть помилку «вузол не
 * знайдено».
 */
export function filterGraph(graph, filters) {
  const visibleItems = graph.nodes.filter(
    (node) => node.type === 'item' && filters.categories.includes(node.category) && filters.statuses.includes(node.status),
  );

  const visibleCategoryKeys = new Set(visibleItems.map((node) => node.category));
  const visibleCategories = graph.nodes.filter((node) => node.type === 'category' && visibleCategoryKeys.has(node.category));

  const nodes = [...visibleCategories, ...visibleItems];
  const visibleIds = new Set(nodes.map((node) => node.id));
  const links = graph.links.filter((link) => visibleIds.has(getEndId(link.source)) && visibleIds.has(getEndId(link.target)));

  return { nodes, links };
}

export function getNeighborIds(links, nodeId) {
  const result = new Set([nodeId]);
  for (const link of links) {
    const sourceId = getEndId(link.source);
    const targetId = getEndId(link.target);
    if (sourceId === nodeId) result.add(targetId);
    if (targetId === nodeId) result.add(sourceId);
  }
  return result;
}

export function findMatchingIds(nodes, search) {
  const query = search.trim().toLowerCase();
  if (query === '') return null;
  const ids = nodes.filter((node) => node.type === 'item' && node.title.toLowerCase().includes(query)).map((node) => node.id);
  return new Set(ids);
}

export function countVisible(graph) {
  return {
    items: graph.nodes.filter((node) => node.type === 'item').length,
    related: graph.links.filter((link) => link.type === 'related').length,
  };
}
