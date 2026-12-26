import { test, expect } from '@playwright/test';

// Home → Library: navigate to the library and filter the catalog by a query.
test('home → library: filtering narrows the catalog', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.nav-item').first()).toBeVisible({ timeout: 15000 });

  await page.getByRole('button', { name: /model kütüphanesi|model library/i }).click();
  await expect(page.getByRole('heading', { name: /model kütüphanesi|model library/i }).first()).toBeVisible();

  await page.locator('#library-search').fill('whisper');
  // Only the matching catalog card remains visible.
  const cards = page.locator('.model-card');
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toHaveText(/whisper/i);
  await expect(page.getByRole('heading', { name: 'YOLO', exact: true })).toHaveCount(0);
  await expect(page.locator('#library-search').first()).toBeVisible();
});
