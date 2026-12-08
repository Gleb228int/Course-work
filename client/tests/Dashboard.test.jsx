import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from './testUtils.jsx';
import * as authService from '../src/services/authService.js';
import * as mediaService from '../src/services/mediaService.js';

vi.mock('../src/services/authService.js', () => ({
  loginRequest: vi.fn(),
  registerRequest: vi.fn(),
  getMeRequest: vi.fn(),
}));
vi.mock('../src/services/mediaService.js', () => ({
  fetchMediaList: vi.fn(),
  fetchMediaStats: vi.fn(),
}));

function makeItem(id, title, category, status, extra = {}) {
  const now = new Date().toISOString();
  return {
    id, title, category, status, rating: null, posterUrl: '', genres: [], createdAt: now, updatedAt: now,
    progress: { current: 1, total: 10, unit: 'episodes', percent: 10, remaining: 9 },
    ...extra,
  };
}

const zelda = makeItem('1', 'Zelda', 'games', 'in_progress');
const dune = makeItem('2', 'Dune', 'books', 'completed');

const STATS = {
  total: 2, addedThisMonth: 2, percentInProgress: 50, percentCompleted: 50,
  byStatus: { planned: 0, in_progress: 1, completed: 1, dropped: 0 },
  byCategory: { games: 1, movies: 0, series: 0, books: 1 },
};

function fakeList(filters) {
  let items = [zelda, dune];
  if (filters.status) items = items.filter((item) => item.status === filters.status);
  if (filters.category) items = items.filter((item) => item.category === filters.category);
  if (filters.search) items = items.filter((item) => item.title.toLowerCase().includes(filters.search.toLowerCase()));
  return Promise.resolve(items);
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  localStorage.setItem('mediahub_token', 'token');
  authService.getMeRequest.mockResolvedValue({ user: { id: 'u1', username: 'Alex', email: 'a@b.com' } });
  mediaService.fetchMediaStats.mockResolvedValue(STATS);
  mediaService.fetchMediaList.mockImplementation(fakeList);
});

async function getLibrarySection() {
  return (await screen.findByRole('heading', { name: 'Ваша бібліотека' })).closest('section');
}

describe('Дашборд', () => {
  it('привітання на ім’я і картки статистики з даними сервера', async () => {
    renderApp('/');

    expect(await screen.findByRole('heading', { level: 1, name: /, Alex\.$/ })).toBeInTheDocument();
    expect(await screen.findByTestId('stat-total-value')).toHaveTextContent('2');
    expect(screen.getByTestId('stat-total')).toHaveTextContent('+2 цього місяця');
    expect(screen.getByTestId('stat-in-progress')).toHaveTextContent('50% бібліотеки');
    expect(screen.getByTestId('stat-completed-value')).toHaveTextContent('1');
    expect(screen.getByTestId('stat-planned-value')).toHaveTextContent('0');
  });

  it('«Продовжити» запитує записи «У процесі» за часом зміни', async () => {
    renderApp('/');

    const continueSection = (await screen.findByRole('heading', { name: 'Продовжити' })).closest('section');
    expect(await within(continueSection).findByText('Zelda')).toBeInTheDocument();
    expect(within(continueSection).queryByText('Dune')).not.toBeInTheDocument();
    expect(mediaService.fetchMediaList).toHaveBeenCalledWith({ status: 'in_progress', sort: 'updated', limit: 4 });
  });

  it('«Останні додані» показує час додавання', async () => {
    renderApp('/');
    const recentSection = (await screen.findByRole('heading', { name: 'Останні додані' })).closest('section');
    expect(await within(recentSection).findAllByText(/^додано /)).toHaveLength(2);
  });

  it('поки статистика вантажиться – скелети карток статистики', async () => {
    mediaService.fetchMediaStats.mockReturnValue(new Promise(() => {}));
    renderApp('/');
    expect(await screen.findAllByTestId('stat-skeleton')).toHaveLength(4);
  });

  it('порожня бібліотека – вітальний блок замість розділів', async () => {
    mediaService.fetchMediaStats.mockResolvedValue({ ...STATS, total: 0 });
    renderApp('/');

    expect(await screen.findByText('Ласкаво просимо до Media Hub!')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Ваша бібліотека' })).not.toBeInTheDocument();
  });
});

describe('Бібліотека: фільтри', () => {
  it('плитка категорії фільтрує бібліотеку; повторний клік знімає фільтр', async () => {
    const user = userEvent.setup();
    renderApp('/');
    const library = await getLibrarySection();
    await within(library).findByText('Dune');

    const booksTile = screen.getByRole('button', { name: /Книги.*Записів: 1/ });
    await user.click(booksTile);
    await waitFor(() => expect(within(library).queryByText('Zelda')).not.toBeInTheDocument());
    expect(booksTile).toHaveAttribute('aria-pressed', 'true');
    expect(within(library).getByRole('tab', { name: 'Книги' })).toHaveAttribute('aria-selected', 'true');

    await user.click(booksTile);
    expect(await within(library).findByText('Zelda')).toBeInTheDocument();
  });

  it('фільтр за статусом і скидання фільтрів', async () => {
    const user = userEvent.setup();
    renderApp('/');
    const library = await getLibrarySection();

    await user.selectOptions(within(library).getByLabelText('Статус'), 'completed');
    await waitFor(() => expect(within(library).queryByText('Zelda')).not.toBeInTheDocument());
    expect(within(library).getByText('Показано: 1')).toBeInTheDocument();

    await user.click(within(library).getByRole('button', { name: 'Скинути фільтри' }));
    expect(await within(library).findByText('Zelda')).toBeInTheDocument();
    expect(within(library).getByLabelText('Статус')).toHaveValue('');
  });

  it('пошук надсилається із затримкою, кнопка × очищає поле', async () => {
    const user = userEvent.setup();
    renderApp('/');
    const library = await getLibrarySection();
    const searchInput = within(library).getByRole('searchbox');

    await user.type(searchInput, 'zel');
    await waitFor(() => expect(within(library).queryByText('Dune')).not.toBeInTheDocument());
    const searchCalls = mediaService.fetchMediaList.mock.calls.filter(([filters]) => filters.search);
    expect(searchCalls.map(([filters]) => filters.search)).toEqual(['zel']);

    await user.click(within(library).getByRole('button', { name: 'Очистити пошук' }));
    expect(searchInput).toHaveValue('');
    expect(await within(library).findByText('Dune')).toBeInTheDocument();
  });

  it('немає збігів – «Нічого не знайдено» з кнопкою скидання', async () => {
    const user = userEvent.setup();
    renderApp('/');
    const library = await getLibrarySection();

    await user.type(within(library).getByRole('searchbox'), 'zzz');
    expect(await within(library).findByText('Нічого не знайдено')).toBeInTheDocument();
  });

  it('фільтри читаються з адреси сторінки', async () => {
    renderApp('/?category=games&status=in_progress&sort=title');
    const library = await getLibrarySection();

    await within(library).findByText('Zelda');
    expect(mediaService.fetchMediaList).toHaveBeenCalledWith({ category: 'games', status: 'in_progress', search: '', sort: 'title' });
    expect(within(library).getByLabelText('Сортування')).toHaveValue('title');
  });

  it('невідомі значення в адресі ігноруються', async () => {
    renderApp('/?category=music&status=lost&sort=random');
    await getLibrarySection();
    await waitFor(() =>
      expect(mediaService.fetchMediaList).toHaveBeenCalledWith({ category: '', status: '', search: '', sort: 'recent' }),
    );
  });
});
