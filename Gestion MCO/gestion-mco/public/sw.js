// Service Worker PWA - Stale-While-Revalidate pour mauvaise 4G (ex. parking)
const CACHE_NAME = 'fleetmanager-pro-v2';
const urlsToCache = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
];

function isCacheableRequest(request) {
  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
  if (url.protocol === 'chrome-extension:' || url.protocol === 'chrome:' || url.protocol === 'moz-extension:' || url.protocol === 'data:' || url.protocol === 'blob:') return false;
  return true;
}

function shouldCacheResponse(response, request) {
  if (!response || response.status !== 200 || response.type !== 'basic') return false;
  const url = new URL(request.url);
  if (url.pathname.includes('/socket') || url.pathname.includes('/realtime')) return false;
  return true;
}

// Installation
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(urlsToCache))
  );
});

// Activation
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names.map((name) => name !== CACHE_NAME && caches.delete(name)))
    ).then(() => self.clients.claim())
  );
});

// Stale-While-Revalidate : affiche le cache immédiatement, met à jour en arrière-plan (prix voitures, 4G faible)
self.addEventListener('fetch', (event) => {
  if (!isCacheableRequest(event.request)) return;

  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(event.request).then((cachedResponse) => {
        const fetchPromise = fetch(event.request)
          .then((networkResponse) => {
            if (shouldCacheResponse(networkResponse, event.request)) {
              cache.put(event.request, networkResponse.clone());
            }
            return networkResponse;
          })
          .catch(() => cachedResponse || new Response('Network error', { status: 408, statusText: 'Network Timeout' }));

        // Données en cache : on renvoie tout de suite, revalidation en arrière-plan
        if (cachedResponse) {
          fetchPromise;
          return cachedResponse;
        }
        return fetchPromise;
      })
    )
  );
});
