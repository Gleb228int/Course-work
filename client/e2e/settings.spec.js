import { test, expect } from '@playwright/test';
import { makeUser, registerViaUi, greetingHeading, TINY_PNG } from './helpers.js';

test('налаштування вигляду зберігаються в профілі та застосовуються на «іншому пристрої»', async ({ page, browser }) => {
  const user = makeUser();
  await registerViaUi(page, user);
  await page.goto('/settings');

  await page.getByRole('radio', { name: 'Темна' }).click();
  await page.getByRole('radio', { name: 'Синій' }).click();
  await page.getByRole('radio', { name: /Великий/ }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await expect(page.locator('html')).toHaveCSS('font-size', '18px');

  // Новий контекст браузера = чистий браузер без localStorage (як інший пристрій)
  const otherDevice = await browser.newContext({ baseURL: test.info().project.use.baseURL });
  const otherPage = await otherDevice.newPage();
  await otherPage.goto('/login');
  await expect(otherPage.locator('html')).not.toHaveClass(/dark/);
  await otherPage.getByLabel('Електронна пошта').fill(user.email);
  await otherPage.getByLabel('Пароль', { exact: true }).fill(user.password);
  await otherPage.getByRole('button', { name: 'Увійти' }).click();

  await expect(greetingHeading(otherPage, user.username)).toBeVisible();
  await expect(otherPage.locator('html')).toHaveClass(/dark/);
  await expect(otherPage.locator('html')).toHaveCSS('font-size', '18px');
  await expect(otherPage.getByRole('link', { name: 'Додати запис' })).toHaveCSS('background-color', 'rgb(59, 130, 246)');
  await otherDevice.close();
});

test('мова, обрана гостем під час реєстрації, зберігається в профіль', async ({ page }) => {
  const user = makeUser();
  await page.goto('/register');
  await page.getByRole('button', { name: 'EN' }).click();
  await page.getByLabel('Username').fill(user.username);
  await page.getByLabel('Email').fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill(user.password);
  await page.getByLabel('Confirm password').fill(user.password);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(greetingHeading(page, user.username)).toBeVisible();

  await page.evaluate(() => localStorage.removeItem('mediahub_settings'));
  await page.reload();
  await page.goto('/settings');
  await expect(page.getByRole('heading', { name: 'Profile & settings' })).toBeVisible();
});

test('зміна імені та аватара видна в шапці', async ({ page }) => {
  const user = makeUser();
  await registerViaUi(page, user);
  await page.getByRole('button', { name: 'Меню користувача' }).click();
  await page.getByRole('menuitem', { name: 'Налаштування' }).click();

  await page.getByLabel('Ім’я користувача').fill(`${user.username} Renamed`);
  await page.getByRole('button', { name: 'Зберегти профіль' }).click();
  await expect(page.getByText('Профіль оновлено')).toBeVisible();
  await expect(page.getByRole('banner')).toContainText(`${user.username} Renamed`);

  await page.getByTestId('avatar-file').setInputFiles(TINY_PNG);
  await expect(page.getByText('Аватар оновлено')).toBeVisible();
  await expect(page.getByRole('banner').locator('img')).toHaveAttribute('src', /\/uploads\/avatars\//);

  await page.reload();
  await expect(page.getByRole('banner')).toContainText(`${user.username} Renamed`);
});

test('зміна пароля: старий пароль більше не підходить, новий – працює', async ({ page }) => {
  const user = makeUser();
  await registerViaUi(page, user);
  await page.goto('/settings');

  await page.getByLabel('Поточний пароль').fill(user.password);
  await page.getByLabel('Новий пароль', { exact: true }).fill('BrandNew789');
  await page.getByLabel('Повторіть новий пароль').fill('BrandNew789');
  await page.getByRole('button', { name: 'Оновити пароль' }).click();
  await expect(page.getByText('Пароль змінено')).toBeVisible();

  await page.getByRole('button', { name: 'Вийти' }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.getByLabel('Електронна пошта').fill(user.email);
  await page.getByLabel('Пароль', { exact: true }).fill(user.password);
  await page.getByRole('button', { name: 'Увійти' }).click();
  await expect(page.getByText('Неправильна пошта або пароль')).toBeVisible();

  await page.getByLabel('Пароль', { exact: true }).fill('BrandNew789');
  await page.getByRole('button', { name: 'Увійти' }).click();
  await expect(greetingHeading(page, user.username)).toBeVisible();
});

test('вихід зі сторінки налаштувань', async ({ page }) => {
  await registerViaUi(page, makeUser());
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Вийти' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText('Ви вийшли з акаунта')).toBeVisible();
});
