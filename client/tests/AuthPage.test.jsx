import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp, axiosError } from './testUtils.jsx';
import * as authService from '../src/services/authService.js';

vi.mock('../src/services/authService.js', () => ({
  loginRequest: vi.fn(),
  registerRequest: vi.fn(),
  getMeRequest: vi.fn(),
}));

vi.mock('../src/services/mediaService.js', () => ({
  fetchMediaList: vi.fn().mockResolvedValue([]),
  fetchMediaStats: vi.fn().mockResolvedValue({
    total: 0, addedThisMonth: 0, percentInProgress: 0, percentCompleted: 0,
    byStatus: { planned: 0, in_progress: 0, completed: 0, dropped: 0 },
    byCategory: { games: 0, movies: 0, series: 0, books: 0 },
  }),
}));

const fakeUser = { id: '1', email: 'alex@example.com', username: 'Alex' };

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

describe('Екран входу', () => {
  it('кнопка «Увійти» неактивна, поки поля порожні, і активна після заповнення', async () => {
    const user = userEvent.setup();
    renderApp('/login');

    const button = screen.getByRole('button', { name: 'Увійти' });
    expect(button).toBeDisabled();

    await user.type(screen.getByLabelText('Електронна пошта'), 'alex@example.com');
    await user.type(screen.getByLabelText('Пароль'), 'anything');
    expect(button).toBeEnabled();
  });

  it('показує помилку формату e-mail лише після виходу з поля', async () => {
    const user = userEvent.setup();
    renderApp('/login');

    await user.type(screen.getByLabelText('Електронна пошта'), 'wrong-email');
    expect(screen.queryByText('Некоректний формат пошти')).not.toBeInTheDocument();

    await user.tab();
    expect(screen.getByText('Некоректний формат пошти')).toBeInTheDocument();
    expect(screen.getByLabelText('Електронна пошта')).toHaveAttribute('aria-invalid', 'true');
  });

  it('успішний вхід зберігає токен і відкриває головну', async () => {
    authService.loginRequest.mockResolvedValue({ token: 'jwt-token', user: fakeUser });
    const user = userEvent.setup();
    renderApp('/login');

    await user.type(screen.getByLabelText('Електронна пошта'), 'alex@example.com');
    await user.type(screen.getByLabelText('Пароль'), 'Secret123');
    await user.click(screen.getByRole('button', { name: 'Увійти' }));

    expect(await screen.findByRole('heading', { level: 1, name: /, Alex.$/ })).toBeInTheDocument();
    expect(localStorage.getItem('mediahub_token')).toBe('jwt-token');
    expect(authService.loginRequest).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'alex@example.com', password: 'Secret123' }),
    );
  });

  it('невірний пароль показує toast-повідомлення', async () => {
    authService.loginRequest.mockRejectedValue(axiosError(401, { code: 'invalid_credentials' }));
    const user = userEvent.setup();
    renderApp('/login');

    await user.type(screen.getByLabelText('Електронна пошта'), 'alex@example.com');
    await user.type(screen.getByLabelText('Пароль'), 'Wrong123');
    await user.click(screen.getByRole('button', { name: 'Увійти' }));

    expect(await screen.findByText('Неправильна пошта або пароль')).toBeInTheDocument();
  });

  it('перемикач мови змінює тексти на англійські', async () => {
    const user = userEvent.setup();
    renderApp('/login');

    await user.click(screen.getByRole('button', { name: 'EN' }));

    expect(screen.getByRole('heading', { name: 'Sign in to your account' })).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('mediahub_settings')).language).toBe('en');
  });

  it('кнопка-«око» показує і приховує пароль', async () => {
    const user = userEvent.setup();
    renderApp('/login');
    const passwordInput = screen.getByLabelText('Пароль');

    expect(passwordInput).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: 'Показати пароль' }));
    expect(passwordInput).toHaveAttribute('type', 'text');
    await user.click(screen.getByRole('button', { name: 'Приховати пароль' }));
    expect(passwordInput).toHaveAttribute('type', 'password');
  });
});

describe('Екран реєстрації', () => {
  async function fillRegisterForm(user, overrides = {}) {
    const values = { username: 'Alex', email: 'alex@example.com', password: 'Secret123', confirm: 'Secret123', ...overrides };
    await user.type(screen.getByLabelText('Ім’я користувача'), values.username);
    await user.type(screen.getByLabelText('Електронна пошта'), values.email);
    await user.type(screen.getByLabelText('Пароль'), values.password);
    await user.type(screen.getByLabelText('Підтвердження пароля'), values.confirm);
    await user.tab();
  }

  it('чек-лист пароля позначає виконані правила', async () => {
    const user = userEvent.setup();
    renderApp('/register');

    await user.type(screen.getByLabelText('Пароль'), 'abc1');

    const checklist = screen.getByTestId('password-checklist');
    expect(checklist.querySelector('[data-done="true"]')).toBeInTheDocument();
    expect(screen.getByText('Мала літера').closest('li')).toHaveAttribute('data-done', 'true');
    expect(screen.getByText('Велика літера').closest('li')).toHaveAttribute('data-done', 'false');
  });

  it('паролі, що не збігаються, блокують кнопку і показують помилку', async () => {
    const user = userEvent.setup();
    renderApp('/register');

    await fillRegisterForm(user, { confirm: 'Secret999' });

    expect(screen.getByText('Паролі не збігаються')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Створити акаунт' })).toBeDisabled();
  });

  it('зайнятий e-mail підсвічується під полем e-mail', async () => {
    authService.registerRequest.mockRejectedValue(axiosError(409, { code: 'email_taken' }));
    const user = userEvent.setup();
    renderApp('/register');

    await fillRegisterForm(user);
    await user.click(screen.getByRole('button', { name: 'Створити акаунт' }));

    expect(await screen.findByText('Ця пошта вже зареєстрована')).toBeInTheDocument();
    expect(screen.getByLabelText('Електронна пошта')).toHaveAttribute('aria-invalid', 'true');
  });

  it('успішна реєстрація відкриває головну', async () => {
    authService.registerRequest.mockResolvedValue({ token: 't', user: fakeUser });
    const user = userEvent.setup();
    renderApp('/register');

    await fillRegisterForm(user);
    await user.click(screen.getByRole('button', { name: 'Створити акаунт' }));

    expect(await screen.findByRole('heading', { level: 1, name: /, Alex.$/ })).toBeInTheDocument();
  });
});

describe('Захист маршрутів', () => {
  it('гість, що відкрив головну, потрапляє на екран входу', () => {
    renderApp('/');
    expect(screen.getByRole('heading', { name: 'Вхід до акаунта' })).toBeInTheDocument();
  });

  it('після входу користувач повертається на сторінку, куди йшов до перенаправлення', async () => {
    authService.loginRequest.mockResolvedValue({ token: 't', user: fakeUser });
    const user = userEvent.setup();
    renderApp('/media/new');

    await user.type(screen.getByLabelText('Електронна пошта'), 'alex@example.com');
    await user.type(screen.getByLabelText('Пароль'), 'Secret123');
    await user.click(screen.getByRole('button', { name: 'Увійти' }));

    expect(await screen.findByRole('heading', { name: 'Новий запис' })).toBeInTheDocument();
  });

  it('користувач із чинним токеном одразу бачить головну, а /login перенаправляє на головну', async () => {
    localStorage.setItem('mediahub_token', 'saved-token');
    authService.getMeRequest.mockResolvedValue({ user: fakeUser });
    renderApp('/login');

    expect(await screen.findByRole('heading', { level: 1, name: /, Alex.$/ })).toBeInTheDocument();
  });

  it('недійсний збережений токен видаляється, показується вхід', async () => {
    localStorage.setItem('mediahub_token', 'expired-token');
    authService.getMeRequest.mockRejectedValue(axiosError(401, { code: 'token_invalid' }));
    renderApp('/');

    expect(await screen.findByRole('heading', { name: 'Вхід до акаунта' })).toBeInTheDocument();
    expect(localStorage.getItem('mediahub_token')).toBeNull();
  });
});
