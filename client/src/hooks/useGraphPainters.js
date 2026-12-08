import { useCallback } from 'react';
import { useSettings } from '../context/SettingsContext.jsx';
import { drawNode } from '../utils/graphDraw.js';
import { getEndId, getNeighborIds } from '../utils/graphData.js';

// Кольори ребер: зв’язки «категорія → запис» – бліді, користувацькі зв’язки – помітніші,
// ребра наведеного вузла – контрастні. Для темної теми контрастний колір – світлий, інакше ребро не видно.
const LINK_COLORS = {
  light: {
    category: 'rgba(161, 161, 170, 0.35)',
    related: 'rgba(113, 113, 122, 0.8)',
    highlighted: 'rgba(24, 24, 27, 0.9)',
    dimmed: 'rgba(161, 161, 170, 0.08)',
  },
  dark: {
    category: 'rgba(113, 113, 122, 0.35)',
    related: 'rgba(161, 161, 170, 0.75)',
    highlighted: 'rgba(244, 244, 245, 0.9)',
    dimmed: 'rgba(113, 113, 122, 0.1)',
  },
};

function getLinkPalette() {
  return document.documentElement.classList.contains('dark') ? LINK_COLORS.dark : LINK_COLORS.light;
}

/**
 * Підсвічування як в Obsidian: при наведенні сусіди яскраві, решта блідне. useCallback не дає
 * бібліотеці отримувати «нові» функції на кожен рендер.
 */
export function useGraphPainters({ links, selectedId, hoveredId, matchingIds }) {
  const { t } = useSettings();
  const highlightedIds = hoveredId ? getNeighborIds(links, hoveredId) : null;

  const paintNode = useCallback(
    (node, ctx, globalScale) => {
      let isDimmed = false;
      if (matchingIds) isDimmed = !matchingIds.has(node.id);
      else if (highlightedIds) isDimmed = !highlightedIds.has(node.id);

      drawNode(node, ctx, globalScale, {
        label: node.type === 'category' ? t(`category.${node.category}`) : node.title,
        isSelected: node.id === selectedId,
        isHovered: node.id === hoveredId,
        isDimmed,
      });
    },
    [t, selectedId, hoveredId, matchingIds, highlightedIds],
  );

  const getLinkColor = useCallback(
    (link) => {
      const palette = getLinkPalette();
      if (matchingIds) return palette.dimmed;
      if (hoveredId) {
        const touchesHovered = getEndId(link.source) === hoveredId || getEndId(link.target) === hoveredId;
        return touchesHovered ? palette.highlighted : palette.dimmed;
      }
      return palette[link.type];
    },
    [matchingIds, hoveredId],
  );

  return { paintNode, getLinkColor };
}
