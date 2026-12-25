import { test, expect } from '@playwright/test';

// Training: load the sample CSV, run the local-engine MLP, and see the result.
test('training: sample dataset trains to completion with the local engine', async ({ page }) => {
  test.setTimeout(150_000);
  await page.goto('/');
  await expect(page.locator('.nav-item').first()).toBeVisible({ timeout: 15000 });

  await page.getByRole('button', { name: /eğitimler|training/i }).first().click();
  await expect(page.locator('.vision-input-panel')).toBeVisible();

  await page.getByRole('button', { name: /örnek veri setiyle dene|try the sample dataset/i }).click();
  // The dataset summary appears once the sample is loaded (target column auto-picked).
  await expect(page.locator('.empty-hint')).toContainText(/Sınıflandırma|Regresyon|classification|regression/i);

  await page.getByRole('button', { name: /yerel motorda eğit|train with the local engine/i }).click();

  // The local-engine mode renders a badge once training is done; metrics follow.
  await expect(page.locator('.vision-result-panel .runtime-badge')).toBeVisible({ timeout: 120_000 });
  await expect(page.locator('.vision-answer')).toBeVisible();
});
