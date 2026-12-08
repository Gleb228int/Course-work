import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from './testUtils.jsx';
import * as authService from '../src/services/authService.js';
import * as mediaService from '../src/services/mediaService.js';
import * as noteService from '../src/services/noteService.js';

vi.mock('../src/services/authService.js', () => ({
  loginRequest: vi.fn(),
  registerRequest: vi.fn(),
  getMeRequest: vi.fn(),
}));
vi.mock('../src/services/mediaService.js', () => ({
  fetchMediaItem: vi.fn(),
  fetchMediaList: vi.fn(),
  patchMediaItem: vi.fn(),
  changeMediaProgress: vi.fn(),
  linkMediaItems: vi.fn(),
  unlinkMediaItems: vi.fn(),
  deleteMediaItem: vi.fn(),
}));
vi.mock('../src/services/noteService.js', () => ({
  fetchNotes: vi.fn(),
  createNote: vi.fn(),
  updateNote: vi.fn(),
  deleteNote: vi.fn(),
}));

const book = { id: 'b1', title: 'Shōgun (novel)', category: 'books', status: 'planned', posterUrl: '' };
const shogun = {
  id: 'm1', title: 'Shōgun', category: 'series', status: 'in_progress', rating: 9, creator: 'FX', year: 2024,
  season: 1, genres: [], description: 'Feudal Japan.', posterUrl: '', startDate: null,
  progress: { current: 4, total: 12, unit: 'episodes', percent: 33, remaining: 8 },
  relatedItems: [book],
};
const note = { id: 'n1', mediaId: 'm1', text: 'Strong opening.', createdAt: '2026-11-20T18:00:00Z', updatedAt: '2026-11-20T18:00:00Z' };

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  localStorage.setItem('mediahub_token', 'token');
  authService.getMeRequest.mockResolvedValue({ user: { id: 'u1', username: 'Alex', email: 'a@b.com' } });
  mediaService.fetchMediaItem.mockResolvedValue(shogun);
  noteService.fetchNotes.mockResolvedValue([note]);
});

async function openWorkspace() {
  renderApp('/media/m1');
  await screen.findByRole('heading', { name: 'Shōgun' });
}

describe('Сторінка запису: швидкі зміни', () => {
  it('зміна статусу одразу надсилається на сервер, відповідь сервера відображається', async () => {
    mediaService.patchMediaItem.mockResolvedValue({ ...shogun, status: 'completed', progress: { ...shogun.progress, current: 12, percent: 100 } });
    const user = userEvent.setup();
    await openWorkspace();

    await user.selectOptions(screen.getByLabelText('Статус'), 'completed');

    expect(mediaService.patchMediaItem).toHaveBeenCalledWith('m1', { status: 'completed' });
    expect(await screen.findByText('12 / 12 сер.')).toBeInTheDocument();
  });

  it('клік по оцінці зберігає її', async () => {
    mediaService.patchMediaItem.mockResolvedValue({ ...shogun, rating: 7 });
    const user = userEvent.setup();
    await openWorkspace();

    await user.click(screen.getByRole('button', { name: 'Оцінка 7' }));
    expect(mediaService.patchMediaItem).toHaveBeenCalledWith('m1', { rating: 7 });
    expect(await screen.findByText('7/10')).toBeInTheDocument();
  });

  it('кнопки «+», «−» і «Ще одна» змінюють прогрес через сервер', async () => {
    mediaService.changeMediaProgress.mockResolvedValue({ ...shogun, progress: { ...shogun.progress, current: 5, percent: 42 } });
    const user = userEvent.setup();
    await openWorkspace();

    await user.click(screen.getByRole('button', { name: 'Ще одна' }));
    expect(mediaService.changeMediaProgress).toHaveBeenCalledWith('m1', 1);
    expect(await screen.findByTestId('progress-current')).toHaveTextContent('5');

    await user.click(screen.getByRole('button', { name: 'Зменшити прогрес на 1' }));
    expect(mediaService.changeMediaProgress).toHaveBeenLastCalledWith('m1', -1);
  });

  it('«−» неактивна при нулі, «+» і «Ще одна» – наприкінці', async () => {
    mediaService.fetchMediaItem.mockResolvedValue({ ...shogun, progress: { ...shogun.progress, current: 0, percent: 0 } });
    await openWorkspace();
    expect(screen.getByRole('button', { name: 'Зменшити прогрес на 1' })).toBeDisabled();
  });

  it('прогрес наприкінці – «+» неактивна', async () => {
    mediaService.fetchMediaItem.mockResolvedValue({ ...shogun, status: 'completed', progress: { ...shogun.progress, current: 12, percent: 100 } });
    await openWorkspace();
    expect(screen.getByRole('button', { name: 'Збільшити прогрес на 1' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Ще одна' })).toBeDisabled();
  });

  it('помилка сервера – toast, запис на сторінці не змінюється', async () => {
    const error = new Error('fail');
    error.response = { status: 400, data: { code: 'delta_invalid' } };
    mediaService.changeMediaProgress.mockRejectedValue(error);
    const user = userEvent.setup();
    await openWorkspace();

    await user.click(screen.getByRole('button', { name: 'Ще одна' }));
    expect(await screen.findByText('Некоректна зміна прогресу')).toBeInTheDocument();
    expect(screen.getByTestId('progress-current')).toHaveTextContent('4');
  });
});

describe('Зв’язки', () => {
  it('пов’язані записи – чипи з посиланнями; «×» прибирає зв’язок', async () => {
    mediaService.unlinkMediaItems.mockResolvedValue({ ...shogun, relatedItems: [] });
    const user = userEvent.setup();
    await openWorkspace();

    const related = screen.getByTestId('related-items');
    expect(within(related).getByRole('link', { name: 'Shōgun (novel)' })).toHaveAttribute('href', '/media/b1');

    await user.click(screen.getByRole('button', { name: 'Прибрати зв’язок з «Shōgun (novel)»' }));
    expect(mediaService.unlinkMediaItems).toHaveBeenCalledWith('m1', 'b1');
    await waitFor(() => expect(within(related).queryByRole('link')).not.toBeInTheDocument());
    expect(screen.getByText('Зв’язок прибрано')).toBeInTheDocument();
  });

  it('вікно вибору не пропонує сам запис і вже пов’язані; вибір зв’язує', async () => {
    const hades = { id: 'h1', title: 'Hades', category: 'games', status: 'planned', posterUrl: '' };
    mediaService.fetchMediaList.mockResolvedValue([shogun, book, hades]);
    mediaService.linkMediaItems.mockResolvedValue({ ...shogun, relatedItems: [book, hades] });
    const user = userEvent.setup();
    await openWorkspace();

    await user.click(screen.getByRole('button', { name: 'Зв’язати' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('searchbox')).toHaveFocus();
    const options = await within(dialog).findAllByRole('button', { name: /Hades|Shōgun/ });
    expect(options.map((button) => button.textContent)).toEqual(['HadesІгри']);

    await user.click(options[0]);
    expect(mediaService.linkMediaItems).toHaveBeenCalledWith('m1', 'h1');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await within(screen.getByTestId('related-items')).findByRole('link', { name: 'Hades' })).toBeInTheDocument();
  });

  it('вікно вибору закривається клавішею Escape', async () => {
    mediaService.fetchMediaList.mockResolvedValue([]);
    const user = userEvent.setup();
    await openWorkspace();

    await user.click(screen.getByRole('button', { name: 'Зв’язати' }));
    expect(await screen.findByText('Немає записів, які можна зв’язати')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('Щоденник нотаток', () => {
  it('показує нотатки з датою і лічильником', async () => {
    await openWorkspace();
    expect(await screen.findByText('Strong opening.')).toBeInTheDocument();
    expect(screen.getByText('Нотаток: 1')).toBeInTheDocument();
  });

  it('порожній щоденник – підказка; кнопка додавання неактивна без тексту', async () => {
    noteService.fetchNotes.mockResolvedValue([]);
    await openWorkspace();
    expect(await screen.findByText('Поки що жодної нотатки. Запишіть перше враження!')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Додати нотатку' })).toBeDisabled();
  });

  it('нова нотатка через Ctrl+Enter з’являється першою, поле очищається', async () => {
    noteService.createNote.mockResolvedValue({ ...note, id: 'n2', text: 'Episode 4!', createdAt: '2026-11-21T10:00:00Z', updatedAt: '2026-11-21T10:00:00Z' });
    const user = userEvent.setup();
    await openWorkspace();
    await screen.findByText('Strong opening.');

    const input = screen.getByLabelText('Нова нотатка');
    await user.type(input, '  Episode 4!  ');
    expect(screen.getByText(/^10 \/ 5000/)).toBeInTheDocument();
    await user.keyboard('{Control>}{Enter}{/Control}');

    expect(noteService.createNote).toHaveBeenCalledWith('m1', 'Episode 4!');
    await waitFor(() => expect(input).toHaveValue(''));
    const notes = screen.getAllByTestId('note');
    expect(notes[0]).toHaveTextContent('Episode 4!');
    expect(screen.getByText('Нотаток: 2')).toBeInTheDocument();
  });

  it('якщо зберегти не вдалося – текст у полі залишається', async () => {
    const error = new Error('fail');
    error.response = { status: 400, data: { code: 'note_too_long' } };
    noteService.createNote.mockRejectedValue(error);
    const user = userEvent.setup();
    await openWorkspace();

    const input = screen.getByLabelText('Нова нотатка');
    await user.type(input, 'Important thought');
    await user.click(screen.getByRole('button', { name: 'Додати нотатку' }));

    expect(await screen.findByText('Нотатка довша за 5000 символів')).toBeInTheDocument();
    expect(input).toHaveValue('Important thought');
  });

  it('редагування нотатки: поле з текстом, «Зберегти» оновлює', async () => {
    noteService.updateNote.mockResolvedValue({ ...note, text: 'Edited text', updatedAt: '2026-11-21T10:00:00Z' });
    const user = userEvent.setup();
    await openWorkspace();
    await screen.findByText('Strong opening.');

    await user.click(screen.getByRole('button', { name: 'Редагувати нотатку' }));
    const editor = screen.getByLabelText('Редагувати нотатку', { selector: 'textarea' });
    expect(editor).toHaveValue('Strong opening.');
    await user.clear(editor);
    await user.type(editor, 'Edited text');
    await user.click(screen.getByRole('button', { name: 'Зберегти' }));

    expect(noteService.updateNote).toHaveBeenCalledWith('n1', 'Edited text');
    expect(await screen.findByText('Edited text')).toBeInTheDocument();
    expect(screen.getByText(/змінено/)).toBeInTheDocument();
  });

  it('видалення нотатки – через вікно підтвердження', async () => {
    noteService.deleteNote.mockResolvedValue();
    const user = userEvent.setup();
    await openWorkspace();
    await screen.findByText('Strong opening.');

    await user.click(screen.getByRole('button', { name: 'Видалити нотатку' }));
    const dialog = screen.getByRole('alertdialog');
    expect(dialog).toHaveTextContent('Видалити нотатку?');
    await user.click(within(dialog).getByRole('button', { name: 'Видалити' }));

    expect(noteService.deleteNote).toHaveBeenCalledWith('n1');
    await waitFor(() => expect(screen.queryByText('Strong opening.')).not.toBeInTheDocument());
  });
});
