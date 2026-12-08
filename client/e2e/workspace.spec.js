import { test, expect } from '@playwright/test';
import { makeUser, registerViaUi } from './helpers.js';

async function createItem(page, data) {
  const token = await page.evaluate(() => localStorage.getItem('mediahub_token'));
  const response = await page.request.post('/api/media', { data, headers: { Authorization: `Bearer ${token}` } });
  return (await response.json()).item;
}

test.beforeEach(async ({ page }) => {
  await registerViaUi(page, makeUser());
});

test('статус, оцінка і кнопки прогресу зберігаються на сервері', async ({ page }) => {
  const item = await createItem(page, { title: 'Severance', category: 'series', progress: { current: 0, total: 3 } });
  await page.goto(`/media/${item.id}`);

  await page.getByRole('button', { name: 'Оцінка 8' }).click();
  await expect(page.getByTestId('rating-value')).toHaveText('8/10');

  await page.getByRole('button', { name: 'Ще одна' }).click();
  await expect(page.getByTestId('progress-current')).toHaveText('1');
  await expect(page.getByLabel('Статус')).toHaveValue('in_progress');

  await page.getByLabel('Статус').selectOption('completed');
  await expect(page.getByTestId('progress-current')).toHaveText('3');
  await expect(page.getByRole('button', { name: 'Збільшити прогрес на 1' })).toBeDisabled();

  await page.reload();
  await expect(page.getByTestId('rating-value')).toHaveText('8/10');
  await expect(page.getByLabel('Статус')).toHaveValue('completed');
});

test('зв’язок двосторонній, перехід за чипом, видалення запису прибирає зв’язок', async ({ page }) => {
  const shogun = await createItem(page, { title: 'Shōgun', category: 'series' });
  await createItem(page, { title: 'Shōgun (novel)', category: 'books' });
  await page.goto(`/media/${shogun.id}`);

  await page.getByRole('button', { name: 'Зв’язати' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('searchbox').fill('novel');
  await dialog.getByRole('button', { name: /Shōgun \(novel\)/ }).click();
  await expect(page.getByText('Зв’язок з «Shōgun (novel)» додано')).toBeVisible();

  await page.getByTestId('related-items').getByRole('link', { name: 'Shōgun (novel)' }).click();
  await expect(page.getByRole('heading', { name: 'Shōgun (novel)' })).toBeVisible();
  await expect(page.getByTestId('related-items').getByRole('link', { name: 'Shōgun' })).toBeVisible();

  await page.getByTestId('related-items').getByRole('link', { name: 'Shōgun' }).click();
  await expect(page.getByRole('heading', { name: 'Shōgun', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Видалити запис' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Видалити' }).click();
  await page.getByTestId('media-card').filter({ hasText: 'Shōgun (novel)' }).click();
  await expect(page.getByTestId('related-items').getByRole('link')).toHaveCount(0);
});

test('щоденник: додати, відредагувати і видалити нотатку', async ({ page }) => {
  const item = await createItem(page, { title: 'Dune', category: 'books' });
  await page.goto(`/media/${item.id}`);
  await expect(page.getByText('Поки що жодної нотатки')).toBeVisible();

  await page.getByLabel('Нова нотатка').fill('Fear is the mind-killer.');
  await page.getByRole('button', { name: 'Додати нотатку' }).click();
  await expect(page.getByTestId('note')).toHaveCount(1);
  await expect(page.getByLabel('Нова нотатка')).toHaveValue('');

  await page.getByLabel('Нова нотатка').fill('Second thought');
  await page.getByLabel('Нова нотатка').press('Control+Enter');
  await expect(page.getByTestId('note').first()).toContainText('Second thought');

  const firstNote = page.getByTestId('note').first();
  await firstNote.hover();
  await firstNote.getByRole('button', { name: 'Редагувати нотатку' }).click();
  await firstNote.getByRole('textbox').fill('Second thought, edited');
  await firstNote.getByRole('button', { name: 'Зберегти' }).click();
  await expect(page.getByTestId('note').first()).toContainText('Second thought, edited');
  await expect(page.getByTestId('note').first()).toContainText('змінено');

  await page.getByTestId('note').first().hover();
  await page.getByTestId('note').first().getByRole('button', { name: 'Видалити нотатку' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Видалити' }).click();
  await expect(page.getByTestId('note')).toHaveCount(1);

  await page.reload();
  await expect(page.getByTestId('note')).toHaveCount(1);
  await expect(page.getByTestId('note')).toContainText('Fear is the mind-killer.');
});
