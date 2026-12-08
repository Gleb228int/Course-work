import { test, expect } from '@playwright/test';
import { makeUser, registerViaUi } from './helpers.js';

const ITEMS = [
  { title: 'The Witcher 3', category: 'games', status: 'completed', rating: 10 },
  { title: 'Zelda', category: 'games', status: 'in_progress', progress: { current: 10, total: 60, unit: 'hours' } },
  { title: 'Dune', category: 'books', status: 'planned' },
  { title: 'Witcher stories', category: 'books', status: 'in_progress', progress: { current: 50, total: 300, unit: 'pages' } },
];

test.beforeEach(async ({ page }) => {
  await registerViaUi(page, makeUser());
  const token = await page.evaluate(() => localStorage.getItem('mediahub_token'));
  for (const item of ITEMS) {
    await page.request.post('/api/media', { data: item, headers: { Authorization: `Bearer ${token}` } });
  }
  await page.reload();
});

test('статистика і блоки дашборду відображають дані бібліотеки', async ({ page }) => {
  await expect(page.getByTestId('stat-total-value')).toHaveText('4');
  await expect(page.getByTestId('stat-in-progress-value')).toHaveText('2');
  await expect(page.getByTestId('stat-in-progress')).toContainText('50% бібліотеки');
  await expect(page.getByTestId('stat-completed-value')).toHaveText('1');
  await expect(page.getByTestId('stat-planned-value')).toHaveText('1');

  const continueSection = page.locator('section', { has: page.getByRole('heading', { name: 'Продовжити' }) });
  await expect(continueSection.getByTestId('compact-card')).toHaveCount(2);
  await expect(continueSection).not.toContainText('Dune');

  const recentSection = page.locator('section', { has: page.getByRole('heading', { name: 'Останні додані' }) });
  await expect(recentSection.getByTestId('compact-card').first()).toContainText('Witcher stories');
});

test('плитка категорії і пошук фільтрують бібліотеку; фільтри зберігаються в адресі', async ({ page }) => {
  const library = page.locator('section', { has: page.getByRole('heading', { name: 'Ваша бібліотека' }) });
  await expect(library.getByTestId('media-card')).toHaveCount(4);

  await page.getByRole('button', { name: /Ігри/ }).first().click();
  await expect(library.getByTestId('media-card')).toHaveCount(2);
  await expect(page).toHaveURL(/category=games/);

  await library.getByRole('searchbox').fill('witcher');
  await expect(library.getByTestId('media-card')).toHaveCount(1);
  await expect(library.getByTestId('media-card')).toContainText('The Witcher 3');
  await expect(page).toHaveURL(/q=witcher/);

  await page.reload();
  await expect(library.getByRole('searchbox')).toHaveValue('witcher');
  await expect(library.getByTestId('media-card')).toHaveCount(1);

  await library.getByRole('button', { name: 'Скинути фільтри' }).click();
  await expect(library.getByTestId('media-card')).toHaveCount(4);
  await expect(library.getByRole('searchbox')).toHaveValue('');
});

test('кнопка «Назад» повертає попередню категорію', async ({ page }) => {
  const library = page.locator('section', { has: page.getByRole('heading', { name: 'Ваша бібліотека' }) });
  await library.getByRole('tab', { name: 'Книги' }).click();
  await expect(library.getByTestId('media-card')).toHaveCount(2);
  await library.getByRole('tab', { name: 'Ігри' }).click();
  await expect(page).toHaveURL(/category=games/);

  await page.goBack();
  await expect(page).toHaveURL(/category=books/);
  await expect(library.getByRole('tab', { name: 'Книги' })).toHaveAttribute('aria-selected', 'true');
});

test('нічого не знайдено – повідомлення і скидання', async ({ page }) => {
  const library = page.locator('section', { has: page.getByRole('heading', { name: 'Ваша бібліотека' }) });
  await library.getByRole('searchbox').fill('no such title');
  await expect(library.getByText('Нічого не знайдено')).toBeVisible();
  await library.getByRole('button', { name: 'Скинути фільтри' }).last().click();
  await expect(library.getByTestId('media-card')).toHaveCount(4);
});
