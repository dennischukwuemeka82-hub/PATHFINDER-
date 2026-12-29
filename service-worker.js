const CACHE_NAME = 'pathfinder-living-compass-v5';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './pathfinder-icon.webp',
  './hero-support.jpg'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const requestUrl = new URL(request.url);
  // Never cache API responses or authenticated requests: member, payment and admin data are private.
  if (request.headers.has('authorization') || requestUrl.pathname.startsWith('/api/') || requestUrl.pathname.endsWith('/admin.html') || requestUrl.pathname.endsWith('/profile-setup.html')) return;
  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(response => {
        if (response && response.status === 200 && new URL(request.url).origin === self.location.origin) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
