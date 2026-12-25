/** Cache rules for the Kuteka PWA. Private API and auth traffic stay network-only. */

const STATIC_PREFIXES = [
  '/_next/static/',
  '/icons/',
  '/docs/',
  '/favicon',
  '/kuteka-logo',
  '/offline.html',
];

export function isPrivateOrDynamicUrl(url: string): boolean {
  try {
    const parsed = new URL(url, 'https://kutekalink.com');
    if (parsed.hostname.endsWith('supabase.co')) return true;
    if (parsed.pathname.startsWith('/auth')) return true;
    if (parsed.pathname.startsWith('/api/')) return true;
    if (parsed.searchParams.has('access_token')) return true;
    return false;
  } catch {
    return true;
  }
}

export function shouldCacheStaticAsset(url: string, method = 'GET'): boolean {
  if (method.toUpperCase() !== 'GET') return false;
  if (isPrivateOrDynamicUrl(url)) return false;
  try {
    const parsed = new URL(url, 'https://kutekalink.com');
    if (parsed.pathname === '/manifest.webmanifest') return true;
    if (parsed.pathname === '/sw.js') return false;
    return STATIC_PREFIXES.some((prefix) => parsed.pathname.startsWith(prefix));
  } catch {
    return false;
  }
}

export function navigationStrategy(): 'network-first' {
  return 'network-first';
}
