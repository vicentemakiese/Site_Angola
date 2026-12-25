import { describe, expect, it } from 'vitest';
import { isPrivateOrDynamicUrl, navigationStrategy, shouldCacheStaticAsset } from './cache-policy';

describe('PWA cache policy', () => {
  it('caches hashed static assets and icons', () => {
    expect(shouldCacheStaticAsset('https://kutekalink.com/_next/static/chunks/app.js')).toBe(true);
    expect(shouldCacheStaticAsset('https://kutekalink.com/icons/icon-192.png')).toBe(true);
    expect(shouldCacheStaticAsset('https://kutekalink.com/manifest.webmanifest')).toBe(true);
    expect(shouldCacheStaticAsset('https://kutekalink.com/offline.html')).toBe(true);
  });

  it('never caches Supabase, auth or API traffic', () => {
    expect(isPrivateOrDynamicUrl('https://example.supabase.co/rest/v1/properties')).toBe(true);
    expect(shouldCacheStaticAsset('https://example.supabase.co/auth/v1/token')).toBe(false);
    expect(shouldCacheStaticAsset('https://kutekalink.com/auth/entrar')).toBe(false);
    expect(shouldCacheStaticAsset('https://kutekalink.com/api/health')).toBe(false);
    expect(
      shouldCacheStaticAsset('https://kutekalink.com/_next/static/chunks/app.js', 'POST'),
    ).toBe(false);
  });

  it('keeps navigations network-first so private pages are not stored', () => {
    expect(navigationStrategy()).toBe('network-first');
    expect(shouldCacheStaticAsset('https://kutekalink.com/app/fundador')).toBe(false);
  });
});
