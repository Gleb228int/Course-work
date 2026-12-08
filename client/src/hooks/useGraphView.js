import { useMemo, useState } from 'react';
import { useServerData } from './useMediaData.js';
import { useDebouncedValue } from './useDebouncedValue.js';
import { useGraphCamera } from './useGraphCamera.js';
import { fetchGraph } from '../services/graphService.js';
import { filterGraph, findMatchingIds, countVisible } from '../utils/graphData.js';
import { CATEGORIES, STATUSES } from '../constants/media.js';

const ALL_FILTERS = {
  categories: CATEGORIES.map((c) => c.key),
  statuses: STATUSES.map((s) => s.key),
};

export function useGraphView() {
  const camera = useGraphCamera();
  const { data: graph, isLoading, errorCode, reload } = useServerData(fetchGraph, null, 'graph');

  const [filters, setFilters] = useState(ALL_FILTERS);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const debouncedSearch = useDebouncedValue(search, 200);

  // useMemo: перераховуємо видиму частину графа, лише коли змінюються дані або фільтри.
  // Інакше бібліотека отримувала б «новий» граф під час кожного рендеру і перезапускала фізику.
  const visibleGraph = useMemo(() => (graph ? filterGraph(graph, filters) : { nodes: [], links: [] }), [graph, filters]);
  const matchingIds = useMemo(() => findMatchingIds(visibleGraph.nodes, debouncedSearch), [visibleGraph, debouncedSearch]);
  const selectedNode = visibleGraph.nodes.find((node) => node.id === selectedId) || null;

  function toggleFilter(group, key) {
    setFilters((previous) => {
      const values = previous[group];
      const nextValues = values.includes(key) ? values.filter((value) => value !== key) : [...values, key];
      return { ...previous, [group]: nextValues };
    });
  }

  function focusNode(nodeId) {
    setSelectedId(nodeId);
    const node = visibleGraph.nodes.find((candidate) => candidate.id === nodeId);
    if (node) camera.flyToNode(node);
  }

  /**
   * Enter у пошуку – перейти до першого знайденого вузла.
   * Шукаємо за ПОТОЧНИМ текстом, а не за відкладеним (debounce): якщо користувач швидко надрукував
   * і одразу натиснув Enter, відкладене значення ще не встигло оновитися.
   */
  function submitSearch() {
    const matches = findMatchingIds(visibleGraph.nodes, search);
    if (matches && matches.size > 0) focusNode([...matches][0]);
  }

  const zoom = { ...camera, resetLayout: () => camera.resetLayout(visibleGraph.nodes) };
  return {
    graphRef: camera.graphRef, setScale: camera.setScale, zoom,
    graph, isLoading, errorCode, reload,
    visibleGraph, counts: countVisible(visibleGraph),
    filters, toggleFilter,
    search: { search, setSearch, onSearchSubmit: submitSearch, hasNoMatches: matchingIds !== null && matchingIds.size === 0 },
    matchingIds, selectedNode, setSelectedId, focusNode,
  };
}
