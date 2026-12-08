import { test, expect } from '@playwright/test';
import { makeUser, greetingHeading } from './helpers.js';

async function registerViaUi(page, user) {
  await page.goto('/register');
  await page.getByLabel('Ім’я користувача').fill(user.username);
  await page.getByLabel('Електронна пошта').fill(user.email);
  await page.getByLabel('Пароль', { exact: true }).fill(user.password);
  await page.getByLabel('Підтвердження пароля').fill(user.password);
  await page.getByRole('button', { name: 'Створити акаунт' }).click();
}

test('сервер доступний через проксі клієнта', async ({ request }) => {
  const res = await request.get('/api/health');
  expect(await res.json()).toEqual({ status: 'ok' });
});

test('гостя перенаправляє на екран входу', async ({ page }) => {
  await page.goto('/graph');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Вхід до акаунта' })).toBeVisible();
});

test('реєстрація → головна → вихід → вхід → повернення на початкову сторінку', async ({ page }) => {
  const user = makeUser();

  await registerViaUi(page, user);
  await expect(greetingHeading(page, user.username)).toBeVisible();
  await expect(page.getByText(`Вітаємо, ${user.username}!`)).toBeVisible();

  await page.reload();
  await expect(greetingHeading(page, user.username)).toBeVisible();

  await page.getByRole('button', { name: 'Меню користувача' }).click();
  await page.getByRole('menuitem', { name: 'Вийти' }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.goto('/graph');
  await page.getByLabel('Електронна пошта').fill(user.email);
  await page.getByLabel('Пароль', { exact: true }).fill(user.password);
  await page.getByRole('button', { name: 'Увійти' }).click();
  await expect(page).toHaveURL(/\/graph$/);
  await expect(page.getByRole('heading', { name: 'Граф поки порожній' })).toBeVisible();
});

test('повторна реєстрація з тим самим e-mail показує помилку біля поля', async ({ page }) => {
  const user = makeUser();
  await registerViaUi(page, user);
  await expect(greetingHeading(page, user.username)).toBeVisible();

  await page.getByRole('button', { name: 'Меню користувача' }).click();
  await page.getByRole('menuitem', { name: 'Вийти' }).click();

  await registerViaUi(page, { ...user, username: `${user.username}x` });
  await expect(page.getByText('Ця пошта вже зареєстрована')).toBeVisible();
});

test('невірний пароль – toast з помилкою, користувач залишається на екрані входу', async ({ page }) => {
  const user = makeUser();
  await registerViaUi(page, user);
  await page.getByRole('button', { name: 'Меню користувача' }).click();
  await page.getByRole('menuitem', { name: 'Вийти' }).click();

  await page.getByLabel('Електронна пошта').fill(user.email);
  await page.getByLabel('Пароль', { exact: true }).fill('Wrong12345');
  await page.getByRole('button', { name: 'Увійти' }).click();

  await expect(page.getByText('Неправильна пошта або пароль')).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test('обрана мова зберігається після перезавантаження', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: 'EN' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in to your account' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Sign in to your account' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});
