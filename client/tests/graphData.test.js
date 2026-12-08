import { describe, it, expect } from 'vitest';
import { filterGraph, getNeighborIds, findMatchingIds, countVisible, getEndId } from '../src/utils/graphData.js';
import { truncate } from '../src/utils/graphDraw.js';

const ALL = { categories: ['games', 'movies', 'series', 'books'], statuses: ['planned', 'in_progress', 'completed', 'dropped'] };

function makeGraph() {
  return {
    nodes: [
      { id: 'category:games', type: 'category', category: 'games' },
      { id: 'category:books', type: 'category', category: 'books' },
      { id: 'zelda', type: 'item', title: 'Zelda', category: 'games', status: 'in_progress' },
      { id: 'hades', type: 'item', title: 'Hades', category: 'games', status: 'completed' },
      { id: 'dune', type: 'item', title: 'Dune', category: 'books', status: 'planned' },
    ],
    links: [
      { source: 'category:games', target: 'zelda', type: 'category' },
      { source: 'category:games', target: 'hades', type: 'category' },
      { source: 'category:books', target: 'dune', type: 'category' },
      { source: 'zelda', target: 'dune', type: 'related' },
    ],
  };
}

describe('filterGraph', () => {
  it('без фільтрів повертає все, причому ТІ САМІ об’єкти вузлів (координати не губляться)', () => {
    const graph = makeGraph();
    const result = filterGraph(graph, ALL);
    expect(result.nodes).toHaveLength(5);
    expect(result.links).toHaveLength(4);
    expect(result.nodes.find((n) => n.id === 'zelda')).toBe(graph.nodes[2]);
  });

  it('вимкнена категорія приховує свій вузол, записи і всі їхні ребра', () => {
    const result = filterGraph(makeGraph(), { ...ALL, categories: ['games'] });
    expect(result.nodes.map((n) => n.id)).toEqual(['category:games', 'zelda', 'hades']);
    expect(result.links.some((l) => l.type === 'related')).toBe(false);
  });

  it('фільтр статусу; категорія без видимих записів приховується', () => {
    const result = filterGraph(makeGraph(), { ...ALL, statuses: ['completed'] });
    expect(result.nodes.map((n) => n.id)).toEqual(['category:games', 'hades']);
  });

  it('працює, коли бібліотека вже замінила id у ребрах на об’єкти вузлів', () => {
    const graph = makeGraph();
    const nodeById = Object.fromEntries(graph.nodes.map((n) => [n.id, n]));
    graph.links = graph.links.map((l) => ({ ...l, source: nodeById[l.source], target: nodeById[l.target] }));

    const result = filterGraph(graph, { ...ALL, categories: ['books'] });
    expect(result.links).toHaveLength(1);
    expect(getEndId(result.links[0].target)).toBe('dune');
  });
});

describe('getNeighborIds / findMatchingIds / countVisible', () => {
  it('сусіди вузла (включно з ним самим)', () => {
    expect([...getNeighborIds(makeGraph().links, 'zelda')].sort()).toEqual(['category:games', 'dune', 'zelda']);
  });

  it('пошук без урахування регістру лише за записами; порожній пошук – null', () => {
    const nodes = makeGraph().nodes;
    expect([...findMatchingIds(nodes, 'ZEL')]).toEqual(['zelda']);
    expect(findMatchingIds(nodes, 'games').size).toBe(0);
    expect(findMatchingIds(nodes, '   ')).toBeNull();
  });

  it('лічильник: записи і користувацькі зв’язки', () => {
    expect(countVisible(makeGraph())).toEqual({ items: 3, related: 1 });
  });

  it('truncate обрізає довгі підписи', () => {
    expect(truncate('Short', 10)).toBe('Short');
    expect(truncate('A very long title indeed', 10)).toBe('A very lo…');
  });
});
