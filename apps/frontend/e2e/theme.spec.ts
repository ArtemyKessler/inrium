import { expect, test } from '@playwright/test';
import { expectNoHorizontalOverflow } from './support';

test.describe('тема', () => {
  test('за замовчуванням системна, ручний вибір зберігається після reload', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme-pref', 'system');
    await page.getByRole('button', { name: /Тема:/ }).click();
    await page.getByRole('menuitemradio', { name: 'Світла', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('html')).toHaveAttribute('data-theme-pref', 'light');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.getByRole('button', { name: /Тема:/ }).click();
    await page.getByRole('menuitemradio', { name: 'Темна', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expectNoHorizontalOverflow(page);
  });

  test('системна тема реагує на prefers-color-scheme', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  test('на телефоні вибір теми доступний у меню', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Відкрити меню' }).click();
    await page.getByRole('group', { name: 'Тема оформлення' }).getByRole('button', { name: 'Світла' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expectNoHorizontalOverflow(page);
  });

  for (const theme of ['dark', 'light'] as const) {
    for (const width of [320, 375, 390, 768, 1024, 1440]) {
      test(`головна ${width}px у темі ${theme} без горизонтального скролу`, async ({ page }) => {
        await page.addInitScript((value) => localStorage.setItem('inrium-theme', value), theme);
        await page.setViewportSize({ width, height: width < 768 ? 800 : 900 });
        await page.goto('/');
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expect(page.locator('.home-portal__aside')).toHaveCount(0);
        await expectNoHorizontalOverflow(page);
      });
    }
  }
});
