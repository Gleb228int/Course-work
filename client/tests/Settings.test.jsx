import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp, axiosError } from './testUtils.jsx';
import * as authService from '../src/services/authService.js';
import * as userService from '../src/services/userService.js';

vi.mock('../src/services/authService.js', () => ({ loginRequest: vi.fn(), registerRequest: vi.fn(), getMeRequest: vi.fn() }));
vi.mock('../src/services/userService.js', () => ({
  updateProfileRequest: vi.fn(),
  changePasswordRequest: vi.fn(),
  updateSettingsRequest: vi.fn(),
  uploadAvatarRequest: vi.fn(),
  removeAvatarRequest: vi.fn(),
}));
vi.mock('../src/services/mediaService.js', () => ({
  fetchMediaList: vi.fn().mockResolvedValue([]),
  fetchMediaStats: vi.fn().mockResolvedValue({
    total: 0, addedThisMonth: 0, percentInProgress: 0, percentCompleted: 0,
    byStatus: { planned: 0, in_progress: 0, completed: 0, dropped: 0 },
    byCategory: { games: 0, movies: 0, series: 0, books: 0 },
  }),
}));

const DEFAULTS = { language: 'uk', theme: 'light', accentColor: 'zinc', fontSize: 'medium' };
const alex = { id: 'u1', username: 'Alex', email: 'alex@example.com', avatarUrl: '', settings: DEFAULTS };
const root = document.documentElement;

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  root.className = '';
  root.removeAttribute('style');
  localStorage.setItem('mediahub_token', 'old-token');
  authService.getMeRequest.mockResolvedValue({ user: alex });
});

async function openSettings() {
  renderApp('/settings');
  await screen.findByRole('heading', { name: 'Профіль і налаштування' });
}

describe('Профіль', () => {
  it('«Зберегти профіль» активна лише після змін; збереження оновлює шапку і токен', async () => {
    userService.updateProfileRequest.mockResolvedValue({ user: { ...alex, username: 'Alex Morgan' }, token: 'new-token' });
    const user = userEvent.setup();
    await openSettings();

    const save = screen.getByRole('button', { name: 'Зберегти профіль' });
    expect(save).toBeDisabled();

    const username = screen.getByLabelText('Ім’я користувача');
    await user.clear(username);
    await user.type(username, 'Alex Morgan');
    expect(save).toBeEnabled();
    await user.click(save);

    expect(userService.updateProfileRequest).toHaveBeenCalledWith({ username: 'Alex Morgan', email: 'alex@example.com' });
    expect(await screen.findByText('Профіль оновлено')).toBeInTheDocument();
    expect(localStorage.getItem('mediahub_token')).toBe('new-token');
    expect(within(screen.getByRole('banner')).getByText('Alex Morgan')).toBeInTheDocument();
  });

  it('зайнятий e-mail – помилка біля поля; «Скасувати» повертає значення', async () => {
    userService.updateProfileRequest.mockRejectedValue(axiosError(409, { code: 'email_taken' }));
    const user = userEvent.setup();
    await openSettings();

    const email = screen.getByLabelText('Електронна пошта');
    await user.clear(email);
    await user.type(email, 'bob@example.com');
    await user.click(screen.getByRole('button', { name: 'Зберегти профіль' }));
    expect(await screen.findByText('Ця пошта вже зареєстрована')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Скасувати' }));
    expect(email).toHaveValue('alex@example.com');
  });
});

describe('Пароль', () => {
  async function fillPasswordForm(user, current, next, confirm = next) {
    await user.type(screen.getByLabelText('Поточний пароль'), current);
    await user.type(screen.getByLabelText('Новий пароль'), next);
    await user.type(screen.getByLabelText('Повторіть новий пароль'), confirm);
    await user.tab();
  }

  it('новий пароль, що збігається з поточним, – помилка і неактивна кнопка', async () => {
    const user = userEvent.setup();
    await openSettings();
    await fillPasswordForm(user, 'Secret123', 'Secret123');

    expect(screen.getByText('Новий пароль має відрізнятися від поточного')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Оновити пароль' })).toBeDisabled();
  });

  it('невірний поточний пароль – помилка під полем', async () => {
    userService.changePasswordRequest.mockRejectedValue(
      axiosError(400, { code: 'current_password_wrong', errors: { currentPassword: 'current_password_wrong' } }),
    );
    const user = userEvent.setup();
    await openSettings();
    await fillPasswordForm(user, 'Wrong123', 'NewSecret456');
    await user.click(screen.getByRole('button', { name: 'Оновити пароль' }));

    expect(await screen.findByText('Неправильний поточний пароль')).toBeInTheDocument();
  });

  it('успішна зміна – поля очищаються, новий токен зберігається', async () => {
    userService.changePasswordRequest.mockResolvedValue({ token: 'token-after-password' });
    const user = userEvent.setup();
    await openSettings();
    await fillPasswordForm(user, 'Secret123', 'NewSecret456');
    await user.click(screen.getByRole('button', { name: 'Оновити пароль' }));

    expect(await screen.findByText('Пароль змінено')).toBeInTheDocument();
    expect(screen.getByLabelText('Поточний пароль')).toHaveValue('');
    expect(localStorage.getItem('mediahub_token')).toBe('token-after-password');
  });
});

describe('Вигляд', () => {
  it('темна тема застосовується одразу і зберігається на сервері', async () => {
    userService.updateSettingsRequest.mockResolvedValue({ ...alex, settings: { ...DEFAULTS, theme: 'dark' } });
    const user = userEvent.setup();
    await openSettings();

    await user.click(screen.getByRole('radio', { name: 'Темна' }));
    expect(root).toHaveClass('dark');
    expect(userService.updateSettingsRequest).toHaveBeenCalledWith({ theme: 'dark' });
    expect(screen.getByRole('radio', { name: 'Темна' })).toHaveAttribute('aria-checked', 'true');
  });

  it('якщо сервер не зберіг – налаштування відкочується і показується помилка', async () => {
    userService.updateSettingsRequest.mockRejectedValue(new Error('Network Error'));
    const user = userEvent.setup();
    await openSettings();

    await user.click(screen.getByRole('radio', { name: 'Темна' }));
    expect(await screen.findByText('Немає зв’язку із сервером. Перевірте з’єднання.')).toBeInTheDocument();
    expect(root).not.toHaveClass('dark');
  });

  it('акцентний колір і розмір шрифту змінюють CSS сторінки', async () => {
    userService.updateSettingsRequest.mockResolvedValue(alex);
    const user = userEvent.setup();
    await openSettings();

    await user.click(screen.getByRole('radio', { name: 'Фіолетовий' }));
    expect(root.style.getPropertyValue('--accent')).toBe('#7c3aed');

    await user.click(screen.getByRole('radio', { name: /Великий/ }));
    expect(root.style.fontSize).toBe('18px');
  });

  it('перемикання мови перекладає інтерфейс', async () => {
    userService.updateSettingsRequest.mockResolvedValue(alex);
    const user = userEvent.setup();
    await openSettings();

    await user.click(screen.getByRole('radio', { name: 'English' }));
    expect(screen.getByRole('heading', { name: 'Profile & settings' })).toBeInTheDocument();
    expect(root.lang).toBe('en');
  });
});

describe('Аватар', () => {
  it('завантаження аватара показує зображення в шапці; «Прибрати» повертає ініціали', async () => {
    userService.uploadAvatarRequest.mockResolvedValue({ ...alex, avatarUrl: '/uploads/avatars/a.png' });
    userService.removeAvatarRequest.mockResolvedValue(alex);
    const user = userEvent.setup();
    await openSettings();

    const file = new File(['png'], 'me.png', { type: 'image/png' });
    await user.upload(screen.getByTestId('avatar-file'), file);

    expect(userService.uploadAvatarRequest).toHaveBeenCalledWith(file);
    expect(await screen.findByText('Аватар оновлено')).toBeInTheDocument();
    expect(within(screen.getByRole('banner')).getByRole('img', { name: 'Alex' })).toHaveAttribute('src', '/uploads/avatars/a.png');

    await user.click(screen.getByRole('button', { name: 'Прибрати' }));
    await waitFor(() => expect(within(screen.getByRole('banner')).queryByRole('img', { name: 'Alex' })).not.toBeInTheDocument());
  });

  it('невідповідний файл не надсилається на сервер', async () => {
    const user = userEvent.setup({ applyAccept: false });
    await openSettings();
    await user.upload(screen.getByTestId('avatar-file'), new File(['x'], 'doc.pdf', { type: 'application/pdf' }));

    expect(await screen.findByText('Підтримуються лише JPEG, PNG або WebP')).toBeInTheDocument();
    expect(userService.uploadAvatarRequest).not.toHaveBeenCalled();
  });
});

describe('Вихід зі сторінки налаштувань', () => {
  it('після виходу і нового входу відкривається головна, а не налаштування', async () => {
    authService.loginRequest.mockResolvedValue({ token: 't2', user: alex });
    const user = userEvent.setup();
    await openSettings();

    await user.click(screen.getByRole('button', { name: 'Вийти' }));
    expect(await screen.findByRole('heading', { name: 'Вхід до акаунта' })).toBeInTheDocument();

    await user.type(screen.getByLabelText('Електронна пошта'), 'alex@example.com');
    await user.type(screen.getByLabelText('Пароль'), 'Secret123');
    await user.click(screen.getByRole('button', { name: 'Увійти' }));

    expect(await screen.findByRole('heading', { level: 1, name: /, Alex\.$/ })).toBeInTheDocument();
  });
});

describe('Синхронізація налаштувань із профілем', () => {
  it('після входу застосовуються налаштування з профілю (темна тема, англійська)', async () => {
    authService.getMeRequest.mockResolvedValue({ user: { ...alex, settings: { ...DEFAULTS, theme: 'dark', language: 'en' } } });
    renderApp('/settings');

    expect(await screen.findByRole('heading', { name: 'Profile & settings' })).toBeInTheDocument();
    expect(root).toHaveClass('dark');
  });

  it('під час реєстрації надсилаються налаштування, обрані гостем', async () => {
    localStorage.clear();
    authService.registerRequest.mockResolvedValue({ token: 't', user: { ...alex, settings: { ...DEFAULTS, language: 'en' } } });
    const user = userEvent.setup();
    renderApp('/register');

    await user.click(screen.getByRole('button', { name: 'EN' }));
    await user.type(screen.getByLabelText('Username'), 'Alex');
    await user.type(screen.getByLabelText('Email'), 'alex@example.com');
    await user.type(screen.getByLabelText('Password'), 'Secret123');
    await user.type(screen.getByLabelText('Confirm password'), 'Secret123');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() => expect(authService.registerRequest).toHaveBeenCalled());
    expect(authService.registerRequest.mock.calls[0][0].settings).toMatchObject({ language: 'en' });
  });

  it('пошкоджені налаштування в браузері не ламають застосунок', async () => {
    localStorage.setItem('mediahub_settings', '{broken json');
    await openSettings();
    expect(screen.getByRole('radio', { name: 'Українська' })).toHaveAttribute('aria-checked', 'true');
  });
});
