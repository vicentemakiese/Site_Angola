import { expect, test } from '@playwright/test';

const email = process.env.KUTEKA_E2E_EMAIL;
const password = process.env.KUTEKA_E2E_PASSWORD;

test.describe('authenticated beta modules', () => {
  test.skip(!email || !password, 'Set KUTEKA_E2E_EMAIL and KUTEKA_E2E_PASSWORD');

  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/entrar');
    await page.locator('#login-email').fill(email!);
    await page.locator('#login-password').fill(password!);
    await page.getByRole('button', { name: /entrar|sign in|iniciar/i }).click();
    await page.waitForURL(/\/app/, { timeout: 30_000 });
  });

  test('opens founder, partner, trust and explore map surfaces', async ({ page }) => {
    await page.goto('/app/fundador');
    await expect(page.getByRole('heading', { name: /founder|fundador/i }).first()).toBeVisible({
      timeout: 20_000,
    });

    await page.goto('/app/parceiro');
    await expect(page.locator('main')).toBeVisible();

    await page.goto('/app/confianca');
    await expect(page.locator('main')).toBeVisible();

    await page.goto('/app/habitacao/explorar');
    await expect(page.locator('main')).toBeVisible();
    const mapToggle = page.getByRole('button', { name: /mapa|map/i });
    if (await mapToggle.count()) {
      await mapToggle.first().click();
    }
  });
});
