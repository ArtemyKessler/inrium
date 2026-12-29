import { expect, type Page } from '@playwright/test';

export async function login(page: Page, email: string, password: string, next?: string) {
  await page.goto(next ? `/login?next=${encodeURIComponent(next)}` : '/login');
  await page.locator('input[type=email]').fill(email);
  await page.locator('input[type=password]').fill(password);
  await page.getByRole('button', { name: 'Увійти' }).click();
}

/** Кнопка меню користувача в шапці: видима лише для авторизованих (ширина від 1024px). */
export const userMenu = (page: Page) => page.getByRole('button', { name: /^Меню користувача/ });

export async function logout(page: Page) {
  await userMenu(page).click();
  await page.locator('#user-menu').getByRole('button', { name: 'Вийти' }).click();
}

export async function expectNoHorizontalOverflow(page: Page) {
  const size = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(size.scroll, 'сторінка ширша за екран').toBeLessThanOrEqual(size.client);
}
