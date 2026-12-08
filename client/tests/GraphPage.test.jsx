import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useImperativeHandle } from 'react';
import { screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from './testUtils.jsx';
import * as authService from '../src/services/authService.js';
import * as graphService from '../src/services/graphService.js';
import * as noteService from '../src/services/noteService.js';

const graphApi = vi.hoisted(() => ({
  zoom: vi.fn(),
  centerAt: vi.fn(),
  zoomToFit: vi.fn(),
  d3ReheatSimulation: vi.fn(),
  d3Force: () => ({ strength: () => {}, distance: () => {} }),
}));

/** У jsdom немає <canvas>, тому замість полотна кожен вузол малюється кнопкою. */
vi.mock('react-force-graph-2d', () => ({
  default: function FakeForceGraph({ ref, graphData, onNodeClick, onBackgroundClick }) {
    useImperativeHandle(ref, () => graphApi);
    for (const node of graphData.nodes) {
      node.x = 10;
      node.y = 20;
    }
    return (
      <div data-testid="fake-graph">
        {graphData.nodes.map((node) => (
          <button key={node.id} type="button" data-testid={`node-${node.id}`} onClick={() => onNodeClick(node)}>
            {node.title || node.category}
          </button>
        ))}
        <button type="button" data-testid="background" onClick={onBackgroundClick}>bg</button>
        <span data-testid="links-count">{graphData.links.length}</span>
      </div>
    );
  },
}));

vi.mock('../src/services/authService.js', () => ({ loginRequest: vi.fn(), registerRequest: vi.fn(), getMeRequest: vi.fn() }));
vi.mock('../src/services/graphService.js', () => ({ fetchGraph: vi.fn() }));
vi.mock('../src/services/noteService.js', () => ({ fetchNotes: vi.fn() }));

const progress = { current: 4, total: 12, unit: 'episodes', percent: 33 };
const GRAPH = {
  nodes: [
    { id: 'category:series', type: 'category', category: 'series', count: 1 },
    { id: 'category:books', type: 'category', category: 'books', count: 1 },
    { id: 's1', type: 'item', title: 'Shōgun', category: 'series', status: 'in_progress', rating: 9, posterUrl: '', progress, relatedIds: ['b1'] },
    { id: 'b1', type: 'item', title: 'Novel', category: 'books', status: 'planned', rating: null, posterUrl: '', progress: { ...progress, current: 0, percent: 0 }, relatedIds: ['s1'] },
  ],
  links: [
    { source: 'category:series', target: 's1', type: 'category' },
    { source: 'category:books', target: 'b1', type: 'category' },
    { source: 's1', target: 'b1', type: 'related' },
  ],
  stats: { items: 2, related: 1 },
};

// У jsdom немає ResizeObserver: підміняємо на версію, що одразу повідомляє розмір 800×600
class FakeResizeObserver {
  constructor(callback) { this.callback = callback; }
  observe() { this.callback([{ contentRect: { width: 800, height: 600 } }]); }
  disconnect() {}
}

beforeEach(() => {
  vi.clearAllMocks();
  globalThis.ResizeObserver = FakeResizeObserver;
  localStorage.clear();
  localStorage.setItem('mediahub_token', 'token');
  authService.getMeRequest.mockResolvedValue({ user: { id: 'u1', username: 'Alex', email: 'a@b.com' } });
  graphService.fetchGraph.mockImplementation(() => Promise.resolve(structuredClone(GRAPH)));
  noteService.fetchNotes.mockResolvedValue([{ id: 'n1', text: 'Strong opening.', createdAt: '2026-11-20T18:00:00Z' }]);
});

async function openGraph() {
  renderApp('/graph');
  await screen.findByTestId('fake-graph');
}

describe('Сторінка графа', () => {
  it('показує вузли-категорії, записи і лічильник', async () => {
    await openGraph();
    expect(screen.getByTestId('node-category:series')).toBeInTheDocument();
    expect(screen.getByTestId('node-s1')).toHaveTextContent('Shōgun');
    expect(screen.getByTestId('graph-counter')).toHaveTextContent('Записів: 2 · Зв’язків: 1');
  });

  it('клік по запису відкриває панель: статус, зв’язки, останні нотатки, кнопка переходу', async () => {
    const user = userEvent.setup();
    await openGraph();

    await user.click(screen.getByTestId('node-s1'));
    const panel = screen.getByRole('complementary', { name: 'Деталі' });
    expect(within(panel).getByRole('heading', { name: 'Shōgun' })).toBeInTheDocument();
    expect(within(panel).getByText('У процесі')).toBeInTheDocument();
    expect(within(panel).getByText('9/10')).toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: /Novel/ })).toBeInTheDocument();
    expect(await within(panel).findByText('Strong opening.')).toBeInTheDocument();
    expect(noteService.fetchNotes).toHaveBeenCalledWith('s1');
    expect(within(panel).getByRole('link', { name: 'Відкрити запис' })).toHaveAttribute('href', '/media/s1');
    expect(graphApi.centerAt).toHaveBeenCalledWith(10, 20, 500);
  });

  it('клік по пов’язаному запису в панелі обирає його; × і Escape закривають панель', async () => {
    const user = userEvent.setup();
    await openGraph();

    await user.click(screen.getByTestId('node-s1'));
    await user.click(within(screen.getByRole('complementary')).getByRole('button', { name: /Novel/ }));
    expect(screen.getByRole('heading', { name: 'Novel' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Закрити' }));
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();

    await user.click(screen.getByTestId('node-b1'));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  });

  it('клік по категорії – список її записів; клік по фону закриває панель', async () => {
    const user = userEvent.setup();
    await openGraph();

    await user.click(screen.getByTestId('node-category:books'));
    const panel = screen.getByRole('complementary');
    expect(within(panel).getByRole('heading', { name: 'Книги' })).toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: /Novel/ })).toBeInTheDocument();

    await user.click(screen.getByTestId('background'));
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  });

  it('фільтр категорії приховує вузли і ребра, лічильник оновлюється', async () => {
    const user = userEvent.setup();
    await openGraph();

    await user.click(screen.getByRole('checkbox', { name: 'Книги' }));
    expect(screen.queryByTestId('node-b1')).not.toBeInTheDocument();
    expect(screen.queryByTestId('node-category:books')).not.toBeInTheDocument();
    expect(screen.getByTestId('links-count')).toHaveTextContent('1');
    expect(screen.getByTestId('graph-counter')).toHaveTextContent('Записів: 1 · Зв’язків: 0');
  });

  it('фільтр статусу', async () => {
    const user = userEvent.setup();
    await openGraph();
    await user.click(screen.getByRole('checkbox', { name: 'В черзі' }));
    expect(screen.queryByTestId('node-b1')).not.toBeInTheDocument();
    expect(screen.getByTestId('node-s1')).toBeInTheDocument();
  });

  it('пошук + Enter обирає знайдений вузол; «Нічого не знайдено» за відсутності збігів', async () => {
    const user = userEvent.setup();
    await openGraph();
    const search = screen.getByRole('searchbox', { name: 'Пошук вузлів…' });

    await user.type(search, 'zzz');
    expect(await screen.findByText('Нічого не знайдено')).toBeInTheDocument();

    await user.clear(search);
    await user.type(search, 'nov');
    await waitFor(() => expect(screen.queryByText('Нічого не знайдено')).not.toBeInTheDocument());
    await user.keyboard('{Enter}');
    expect(screen.getByRole('heading', { name: 'Novel' })).toBeInTheDocument();
  });

  it('Enter одразу після швидкого введення знаходить вузол (не чекає затримки пошуку)', async () => {
    const user = userEvent.setup();
    await openGraph();
    await user.type(screen.getByRole('searchbox', { name: 'Пошук вузлів…' }), 'nov{Enter}');
    expect(screen.getByRole('heading', { name: 'Novel' })).toBeInTheDocument();
  });

  it('кнопки масштабу викликають методи графа', async () => {
    const user = userEvent.setup();
    await openGraph();

    await user.click(screen.getByRole('button', { name: 'Збільшити' }));
    expect(graphApi.zoom).toHaveBeenCalledWith(1.4, 250);
    await user.click(screen.getByRole('button', { name: 'Вмістити весь граф' }));
    expect(graphApi.zoomToFit).toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Скинути розташування вузлів' }));
    expect(graphApi.d3ReheatSimulation).toHaveBeenCalled();
  });

  it('порожня бібліотека – підказка замість графа', async () => {
    graphService.fetchGraph.mockResolvedValue({ nodes: [], links: [], stats: { items: 0, related: 0 } });
    renderApp('/graph');
    expect(await screen.findByText('Граф поки порожній')).toBeInTheDocument();
    expect(screen.queryByTestId('fake-graph')).not.toBeInTheDocument();
  });
});
