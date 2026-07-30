// Disable service worker caching - always fetch fresh from network
// This version is for development verification only
self.addEventListener('install', event => {
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    (async () => {
      // Delete ALL old caches
      const names = await caches.keys();
      await Promise.all(names.map(n => caches.delete(n)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', event => {
  // Always pass-through to network, never cache
  event.respondWith(fetch(event.request));
});
