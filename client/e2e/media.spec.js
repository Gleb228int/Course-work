import { test, expect } from '@playwright/test';
import { makeUser, registerViaUi, logoutViaUi, TINY_PNG } from './helpers.js';

test('повний цикл: створити з постером → побачити в бібліотеці → змінити → видалити', async ({ page }) => {
  await registerViaUi(page, makeUser());
  await expect(page.getByText('Ласкаво просимо до Media Hub!')).toBeVisible();

  await page.getByRole('link', { name: 'Додати запис' }).click();
  await page.getByLabel('Назва').fill('Shōgun');
  await page.getByRole('button', { name: 'Серіали' }).click();
  await page.getByLabel('Сезон').fill('1');
  await page.getByRole('button', { name: 'Оцінка 9' }).click();
  await page.getByLabel('Пройдено').fill('4');
  await page.getByLabel('Усього').fill('12');
  await page.getByTestId('poster-file').setInputFiles(TINY_PNG);
  await expect(page.locator('img[alt="Shōgun"]')).toBeVisible();
  await page.getByRole('button', { name: 'Створити запис' }).click();

  await expect(page.getByRole('heading', { name: 'Shōgun' })).toBeVisible();
  await expect(page.getByLabel('Статус')).toHaveValue('in_progress');
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '33');
  await expect(page.locator('img[alt="Shōgun"]')).toHaveAttribute('src', /\/uploads\/posters\//);

  await page.getByRole('link', { name: 'До бібліотеки' }).click();
  const card = page.getByTestId('media-card');
  await expect(card).toHaveCount(1);
  await expect(card).toContainText('4 / 12 сер.');

  await card.click();
  await page.getByRole('link', { name: 'Редагувати' }).click();
  await page.getByLabel('Пройдено').fill('12');
  await page.getByRole('button', { name: 'Зберегти зміни' }).click();
  await expect(page.getByText('Зміни збережено')).toBeVisible();
  await expect(page.getByLabel('Статус')).toHaveValue('completed');

  await page.getByRole('button', { name: 'Видалити запис' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Видалити' }).click();
  await expect(page.getByText('Запис «Shōgun» видалено')).toBeVisible();
  await expect(page.getByText('Ласкаво просимо до Media Hub!')).toBeVisible();
});

test('ізоляція: інший користувач не бачить чужий запис навіть за прямим посиланням', async ({ page }) => {
  await registerViaUi(page, makeUser());
  await page.getByRole('link', { name: 'Додати запис' }).click();
  await page.getByLabel('Назва').fill('Secret diary');
  await page.getByRole('button', { name: 'Книги' }).click();
  await page.getByRole('button', { name: 'Створити запис' }).click();
  await expect(page.getByRole('heading', { name: 'Secret diary' })).toBeVisible();
  const privateUrl = page.url();

  await logoutViaUi(page);
  await registerViaUi(page, makeUser());
  await expect(page.getByText('Ласкаво просимо до Media Hub!')).toBeVisible();

  await page.goto(privateUrl);
  await expect(page.getByRole('heading', { name: 'Запис не знайдено' })).toBeVisible();
  await expect(page.getByText('Secret diary')).toHaveCount(0);
});

test('невірне посилання на постер підсвічується, кнопка збереження неактивна', async ({ page }) => {
  await registerViaUi(page, makeUser());
  await page.goto('/media/new');
  await page.getByLabel('Назва').fill('Dune');
  await page.getByRole('button', { name: 'Посилання' }).click();
  await page.getByLabel('Посилання').fill('not a link');

  await expect(page.getByText('Посилання має починатися з http:// або https://')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Створити запис' })).toBeDisabled();
});
