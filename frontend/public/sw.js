// Service Worker for Predictive Corrosion Modeling
// Provides offline caching and background sync

const CACHE_NAME = 'pcm-v1';
const STATIC_CACHE = 'pcm-static-v1';
const DYNAMIC_CACHE = 'pcm-dynamic-v1';

const STATIC_ASSETS = [
  '/',
  '/dashboard',
  '/simulations',
  '/materials',
  '/projects',
  '/reports',
  '/intelligence',
  '/corrosion-atlas',
  '/settings',
  '/manifest.json',
];

// Install: Cache static assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch(() => {
        // Ignore individual failures during install
        console.log('[SW] Some static assets failed to cache');
      });
    })
  );
  self.skipWaiting();
});

// Activate: Clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key !== STATIC_CACHE && key !== DYNAMIC_CACHE)
          .map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

// Fetch: Network-first for API, cache-first for static
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') return;

  // Skip API calls (network only)
  if (url.pathname.startsWith('/api/')) return;

  // Skip WebSocket connections
  if (url.protocol === 'ws:' || url.protocol === 'wss:') return;

  // Static assets: cache-first
  if (
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.jpg') ||
    url.pathname.endsWith('.svg') ||
    url.pathname.endsWith('.ico') ||
    url.pathname.endsWith('.woff2') ||
    url.pathname.endsWith('.woff')
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        return cached || fetch(request).then((response) => {
          const clone = response.clone();
          caches.open(STATIC_CACHE).then((cache) => cache.put(request, clone));
          return response;
        });
      }).catch(() => caches.match('/'))
    );
    return;
  }

  // Pages: network-first with cache fallback
  event.respondWith(
    fetch(request)
      .then((response) => {
        const clone = response.clone();
        caches.open(DYNAMIC_CACHE).then((cache) => cache.put(request, clone));
        return response;
      })
      .catch(() => {
        return caches.match(request).then((cached) => {
          return cached || caches.match('/');
        });
      })
  );
});

// Background sync for failed requests (enable when API supports it)
// self.addEventListener('sync', (event) => {
//   if (event.tag === 'sync-simulations') {
//     event.waitUntil(syncSimulations());
//   }
// });
//
// async function syncSimulations() {
//   const cache = await caches.open(DYNAMIC_CACHE);
//   const keys = await cache.keys();
//   for (const req of keys) {
//     const res = await cache.match(req);
//     if (res && res.headers.get('x-pending-sync')) {
//       await fetch(req, { method: 'POST', body: await res.text() });
//     }
//   }
// }
