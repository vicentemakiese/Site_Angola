import { expect, test } from '@playwright/test';

test('manifest and service worker are public', async ({ request }) => {
  const manifest = await request.get('/manifest.webmanifest');
  expect(manifest.ok()).toBeTruthy();
  const body = await manifest.json();
  expect(body.name).toBe('Kuteka');
  expect(body.display).toBe('standalone');
  expect(body.start_url).toBe('/app');

  const sw = await request.get('/sw.js');
  expect(sw.ok()).toBeTruthy();
  expect(await sw.text()).toContain('kuteka-static-v1');

  const icon = await request.get('/icons/icon-192.png');
  expect(icon.ok()).toBeTruthy();
});

test('login page exposes install metadata', async ({ page }) => {
  await page.goto('/auth/entrar');
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
    'href',
    '/manifest.webmanifest',
  );
  await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toHaveAttribute(
    'content',
    'yes',
  );
});
