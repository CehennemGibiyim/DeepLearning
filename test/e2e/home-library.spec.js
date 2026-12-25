import { test, expect } from '@playwright/test';

// Home → Library: navigate to the library and filter the catalog by a query.
test('home → library: filtering narrows the catalog', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.nav-item').first()).toBeVisible({ timeout: 15000 });

  await page.getByRole('button', { name: /model kütüphanesi|model library/i }).click();
  await expect(page.getByRole('heading', { name: /model kütüphanesi|model library/i })).toBeVisible();

  await page.locator('#library-search').fill('whisper');
  await expect(page.getByText('Whisper', { exact: true })).toBeVisible();
  // Narrowing the catalog keeps only the matching card.
  await expect(page.getByText('YOLO', { exact: true })).toHaveCount(0);
  await expect(page.getByText(/catalog entries shown|katalog kaydı gösteriliyor/i)).toBeVisible();
});
