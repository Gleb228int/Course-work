import { test, expect } from '@playwright/test';
import { makeUser, registerViaUi } from './helpers.js';

/**
 * На полотні не можна «знайти елемент», тому вузол обирається пошуком: камера центрує його, і клік іде
 * в центр полотна.
 */

const SIMULATION_SETTLE_MS = 4500; // cooldownTime графа 4 с – чекаємо, доки вузли перестануть рухатися
const CAMERA_ANIMATION_MS = 700;

test.beforeEach(async ({ page }) => {
  await registerViaUi(page, makeUser());
  const token = await page.evaluate(() => localStorage.getItem('mediahub_token'));
  const headers = { Authorization: `Bearer ${token}` };
  const create = async (data) => (await (await page.request.post('/api/media', { data, headers })).json()).item;

  const shogun = await create({ title: 'Shōgun', category: 'series', status: 'in_progress', rating: 9 });
  const novel = await create({ title: 'Shōgun novel', category: 'books' });
  await create({ title: 'Hades', category: 'games', status: 'completed' });
  await page.request.post(`/api/media/${shogun.id}/links`, { data: { targetId: novel.id }, headers });
  await page.request.post('/api/notes', { data: { mediaId: shogun.id, text: 'Episode 4 was beautifully paced.' }, headers });

  await page.getByRole('link', { name: 'Граф зв’язків' }).click();
  await expect(page.locator('canvas')).toBeVisible();
  await page.waitForTimeout(SIMULATION_SETTLE_MS);
});

async function canvasCenter(page) {
  const box = await page.locator('canvas').boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function centerOnNode(page, title) {
  await page.getByRole('searchbox', { name: 'Пошук вузлів…' }).fill(title);
  await page.getByRole('searchbox', { name: 'Пошук вузлів…' }).press('Enter');
  await expect(page.getByRole('complementary')).toBeVisible();
  await page.getByRole('searchbox', { name: 'Пошук вузлів…' }).fill('');
  await page.getByRole('button', { name: 'Закрити' }).click();
  await page.waitForTimeout(CAMERA_ANIMATION_MS);
}

test('граф відображає записи і зв’язки; пошук відкриває панель з деталями', async ({ page }) => {
  await expect(page.getByTestId('graph-counter')).toHaveText('Записів: 3 · Зв’язків: 1');

  await page.getByRole('searchbox', { name: 'Пошук вузлів…' }).fill('shōgun novel');
  await page.getByRole('searchbox', { name: 'Пошук вузлів…' }).press('Enter');
  const panel = page.getByRole('complementary');
  await expect(panel.getByRole('heading', { name: 'Shōgun novel' })).toBeVisible();

  await panel.getByRole('button', { name: 'Shōgun', exact: true }).click();
  await expect(panel.getByRole('heading', { name: 'Shōgun', exact: true })).toBeVisible();
  await expect(panel.getByText('Episode 4 was beautifully paced.')).toBeVisible();

  await panel.getByRole('link', { name: 'Відкрити запис' }).click();
  await expect(page).toHaveURL(/\/media\//);
  await expect(page.getByRole('heading', { name: 'Shōgun', exact: true })).toBeVisible();
});

test('клік мишею по вузлу на полотні відкриває панель', async ({ page }) => {
  await centerOnNode(page, 'Hades');
  await expect(page.getByRole('complementary')).toHaveCount(0);

  // force-graph дізнається, який вузол під курсором, під час руху миші (у наступному кадрі анімації).
  // Тому, як живий користувач, спочатку наводимо курсор і лише потім клікаємо.
  const center = await canvasCenter(page);
  await page.mouse.move(center.x - 20, center.y - 20);
  await page.mouse.move(center.x, center.y, { steps: 5 });
  await page.waitForTimeout(150);
  await page.mouse.down();
  await page.mouse.up();
  await expect(page.getByRole('complementary').getByRole('heading', { name: 'Hades' })).toBeVisible();
});

test('перетягнутий вузол залишається там, де його відпустили', async ({ page }) => {
  await centerOnNode(page, 'Hades');
  const center = await canvasCenter(page);
  const target = { x: center.x + 160, y: center.y + 90 };

  await page.mouse.move(center.x, center.y);
  await page.mouse.down();
  await page.mouse.move(target.x, target.y, { steps: 15 });
  await page.mouse.up();
  await page.waitForTimeout(1500); // даємо фізиці час – закріплений вузол не повинен «відпливти» назад

  await page.mouse.move(target.x, target.y, { steps: 3 });
  await page.waitForTimeout(150);
  await page.mouse.down();
  await page.mouse.up();
  await expect(page.getByRole('complementary').getByRole('heading', { name: 'Hades' })).toBeVisible();
});

test('масштаб: колесо миші і кнопки змінюють відсоток', async ({ page }) => {
  const zoomLevel = page.getByTestId('zoom-level');
  const initial = await zoomLevel.textContent();

  await page.getByRole('button', { name: 'Збільшити' }).click();
  await expect(zoomLevel).not.toHaveText(initial);
  await page.waitForTimeout(400); // анімація масштабу триває 250 мс – читаємо значення після неї
  const afterButton = parseInt(await zoomLevel.textContent(), 10);
  expect(afterButton).toBeGreaterThan(parseInt(initial, 10));

  const center = await canvasCenter(page);
  await page.mouse.move(center.x, center.y);
  await page.mouse.wheel(0, 600);
  await expect.poll(async () => parseInt(await zoomLevel.textContent(), 10)).toBeLessThan(afterButton);
});

test('фільтри приховують записи і оновлюють лічильник', async ({ page }) => {
  await page.getByRole('checkbox', { name: 'Ігри' }).uncheck();
  await expect(page.getByTestId('graph-counter')).toHaveText('Записів: 2 · Зв’язків: 1');

  await page.getByRole('checkbox', { name: 'В черзі' }).uncheck();
  await expect(page.getByTestId('graph-counter')).toHaveText('Записів: 1 · Зв’язків: 0');
});
