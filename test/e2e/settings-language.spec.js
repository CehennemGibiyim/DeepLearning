import { test, expect } from '@playwright/test';

// Settings: the appearance tab language switch flips the UI to English.
test('settings: language switch re-renders the UI in English', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.nav-item').first()).toBeVisible({ timeout: 15000 });

  await page.getByRole('button', { name: /ayarlar|settings/i }).first().click();
  await expect(page.getByRole('heading', { name: /ayarlar|settings/i })).toBeVisible();

  await page.getByRole('button', { name: /görünüm|appearance/i }).click();
  await page.getByRole('button', { name: /english/i }).click();

  await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible();
  await expect(page.getByText('Local engine', { exact: false })).toBeVisible();
});
