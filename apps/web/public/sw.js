/* Kuteka PWA service worker — static assets only. Private data stays on the network. */
const CACHE = 'kuteka-static-v4';
const STATIC_PREFIXES = [
  '/_next/static/',
  '/icons/',
  '/docs/',
  '/favicon',
  '/kuteka-logo',
  '/offline.html',
];

function isPrivate(url) {
  return (
    url.hostname.endsWith('supabase.co') ||
    url.pathname.startsWith('/auth') ||
    url.pathname.startsWith('/api/') ||
    url.searchParams.has('access_token')
  );
}

function isStatic(url) {
  if (url.pathname === '/manifest.webmanifest') return true;
  return STATIC_PREFIXES.some((prefix) => url.pathname.startsWith(prefix));
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll([
          '/manifest.webmanifest',
          '/icons/icon-192.png?v=round-20261231',
          '/offline.html',
        ]),
      ),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
      ),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (isPrivate(url)) return;

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('/offline.html')));
    return;
  }

  if (!isStatic(url)) return;
  event.respondWith(
    caches.match(request).then((cached) => {
      const fetched = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || fetched;
    }),
  );
});
