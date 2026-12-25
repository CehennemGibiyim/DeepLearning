import { test, expect } from '@playwright/test';

// Settings: the appearance tab language switch flips the UI to English.
test('settings: language switch re-renders the UI in English', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.nav-item').first()).toBeVisible({ timeout: 15000 });

  await page.getByRole('button', { name: /^ayarlar$|settings/i }).first().click();
  await expect(page.locator('.settings-content')).toBeVisible();

  await page.locator('.settings-nav').getByRole('button', { name: /görünüm|appearance/i }).click();
  await page.getByRole('button', { name: /english/i }).click();

  // After the switch the headings come back in English.
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
  await expect(page.locator('.settings-content')).toBeVisible();
});
