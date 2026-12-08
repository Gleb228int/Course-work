import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp, axiosError } from './testUtils.jsx';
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
  fetchMediaItem: vi.fn(),
  createMediaItem: vi.fn(),
  updateMediaItem: vi.fn(),
  deleteMediaItem: vi.fn(),
  uploadPoster: vi.fn(),
}));

vi.mock('../src/services/noteService.js', () => ({
  fetchNotes: vi.fn().mockResolvedValue([]),
}));

const shogun = {
  id: 'm1', userId: 'u1', title: 'Shōgun', category: 'series', status: 'in_progress', rating: 9, creator: 'FX', year: 2024,
  season: 1, genres: ['Drama'], description: 'Feudal Japan.', posterUrl: '', startDate: null,
  progress: { current: 4, total: 12, unit: 'episodes', percent: 33, remaining: 8 },
  relatedItems: [],
};

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  localStorage.setItem('mediahub_token', 'token');
  authService.getMeRequest.mockResolvedValue({ user: { id: 'u1', username: 'Alex', email: 'a@b.com' } });
  mediaService.fetchMediaList.mockResolvedValue([]);
  mediaService.fetchMediaStats.mockResolvedValue({
    total: 0, addedThisMonth: 0, percentInProgress: 0, percentCompleted: 0,
    byStatus: { planned: 0, in_progress: 0, completed: 0, dropped: 0 },
    byCategory: { games: 0, movies: 0, series: 0, books: 0 },
  });
});

describe('Створення запису', () => {
  it('кнопка неактивна без назви; створений запис відкривається', async () => {
    mediaService.createMediaItem.mockResolvedValue({ ...shogun, id: 'new1', title: 'Hades' });
    mediaService.fetchMediaItem.mockResolvedValue({ ...shogun, id: 'new1', title: 'Hades' });
    const user = userEvent.setup();
    renderApp('/media/new');

    const submit = await screen.findByRole('button', { name: 'Створити запис' });
    expect(submit).toBeDisabled();

    await user.type(screen.getByLabelText('Назва'), 'Hades');
    await user.click(screen.getByRole('button', { name: 'Ігри' }));
    await user.click(screen.getByRole('button', { name: 'Оцінка 9' }));
    await user.click(submit);

    expect(mediaService.createMediaItem).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Hades', category: 'games', rating: 9, progress: { current: 0, total: null, unit: 'hours' } }),
    );
    expect(await screen.findByRole('heading', { name: 'Hades' })).toBeInTheDocument();
    expect(screen.getByText('Запис «Hades» додано')).toBeInTheDocument();
  });

  it('поле «Сезон» з’являється лише для серіалів; категорія змінює одиниці прогресу', async () => {
    const user = userEvent.setup();
    renderApp('/media/new');

    await screen.findByLabelText('Назва');
    expect(screen.queryByLabelText('Сезон')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Серіали' }));
    expect(screen.getByLabelText('Сезон')).toBeInTheDocument();
    expect(screen.getByLabelText('Одиниці')).toHaveValue('episodes');

    await user.click(screen.getByRole('button', { name: 'Книги' }));
    expect(screen.getByLabelText('Одиниці')).toHaveValue('pages');
  });

  it('пройдено більше, ніж усього – помилка і неактивна кнопка', async () => {
    const user = userEvent.setup();
    renderApp('/media/new');

    await user.type(await screen.findByLabelText('Назва'), 'Book');
    await user.clear(screen.getByLabelText('Пройдено'));
    await user.type(screen.getByLabelText('Пройдено'), '20');
    await user.type(screen.getByLabelText('Усього'), '10');
    await user.tab();

    expect(screen.getByText('«Пройдено» не може бути більше, ніж «Усього»')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Створити запис' })).toBeDisabled();
  });

  it('повторний клік по обраній оцінці знімає її', async () => {
    const user = userEvent.setup();
    renderApp('/media/new');

    await user.click(await screen.findByRole('button', { name: 'Оцінка 7' }));
    expect(screen.getByTestId('rating-value')).toHaveTextContent('7/10');
    await user.click(screen.getByRole('button', { name: 'Оцінка 7' }));
    expect(screen.getByTestId('rating-value')).toHaveTextContent('Без оцінки');
  });
});

describe('Редагування і видалення', () => {
  it('форма редагування заповнена даними запису і зберігає зміни', async () => {
    mediaService.fetchMediaItem.mockResolvedValue(shogun);
    mediaService.updateMediaItem.mockResolvedValue({ ...shogun, title: 'Shōgun S1' });
    const user = userEvent.setup();
    renderApp('/media/m1/edit');

    const title = await screen.findByLabelText('Назва');
    expect(title).toHaveValue('Shōgun');
    expect(screen.getByLabelText('Сезон')).toHaveValue(1);

    await user.clear(title);
    await user.type(title, 'Shōgun S1');
    await user.click(screen.getByRole('button', { name: 'Зберегти зміни' }));

    expect(mediaService.updateMediaItem).toHaveBeenCalledWith('m1', expect.objectContaining({ title: 'Shōgun S1', season: 1 }));
  });

  it('видалення: діалог, «Скасувати» і Escape закривають без видалення, «Видалити» видаляє', async () => {
    mediaService.fetchMediaItem.mockResolvedValue(shogun);
    mediaService.deleteMediaItem.mockResolvedValue();
    mediaService.fetchMediaList.mockResolvedValue([]);
    const user = userEvent.setup();
    renderApp('/media/m1');

    await user.click(await screen.findByRole('button', { name: 'Видалити запис' }));
    const dialog = screen.getByRole('alertdialog');
    expect(within(dialog).getByRole('button', { name: 'Скасувати' })).toHaveFocus();

    await user.click(within(dialog).getByRole('button', { name: 'Скасувати' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Видалити запис' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(mediaService.deleteMediaItem).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Видалити запис' }));
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Видалити' }));

    expect(mediaService.deleteMediaItem).toHaveBeenCalledWith('m1');
    expect(await screen.findByText('Запис «Shōgun» видалено')).toBeInTheDocument();
    expect(await screen.findByText('Ласкаво просимо до Media Hub!')).toBeInTheDocument();
  });

  it('неіснуючий запис – «Запис не знайдено»', async () => {
    mediaService.fetchMediaItem.mockRejectedValue(axiosError(404, { code: 'media_not_found' }));
    renderApp('/media/unknown');
    expect(await screen.findByRole('heading', { name: 'Запис не знайдено' })).toBeInTheDocument();
  });
});
