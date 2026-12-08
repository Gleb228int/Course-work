export function makeUser() {
  const id = Date.now() + Math.floor(Math.random() * 1000);
  return { username: `User${id}`, email: `user${id}@e2e.test`, password: 'Secret123' };
}

export async function registerViaUi(page, user) {
  await page.goto('/register');
  await page.getByLabel('Ім’я користувача').fill(user.username);
  await page.getByLabel('Електронна пошта').fill(user.email);
  await page.getByLabel('Пароль', { exact: true }).fill(user.password);
  await page.getByLabel('Підтвердження пароля').fill(user.password);
  await page.getByRole('button', { name: 'Створити акаунт' }).click();
  await greetingHeading(page, user.username).waitFor();
}

/**
 * Заголовок-привітання дашборду. Текст залежить від часу доби
 * («Добрий день, Alex.» / «Добрий вечір, Alex.»), тому шукаємо за закінченням «, <ім’я>.»
 */
export function greetingHeading(page, username) {
  return page.getByRole('heading', { level: 1, name: new RegExp(', ' + username + '\\.$') });
}

export async function logoutViaUi(page) {
  await page.getByRole('button', { name: 'Меню користувача' }).click();
  await page.getByRole('menuitem', { name: 'Вийти' }).click();
  await page.waitForURL(/\/login$/);
}

export const TINY_PNG = {
  name: 'poster.png',
  mimeType: 'image/png',
  buffer: Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64',
  ),
};
