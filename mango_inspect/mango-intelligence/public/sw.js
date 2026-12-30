const CACHE = 'mango-intelligence-v3';
self.addEventListener('install', event => { event.waitUntil(caches.open(CACHE).then(cache => cache.add('/').catch(() => undefined))); self.skipWaiting(); });
self.addEventListener('activate', event => { event.waitUntil((async () => { const keys = await caches.keys(); await Promise.all(keys.filter(key => key.startsWith('mango-intelligence-') && key !== CACHE).map(key => caches.delete(key))); await self.clients.claim(); })()); });
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/_next/') || url.searchParams.has('access_token') || url.hash.includes('access_token')) return;
  event.respondWith(fetch(event.request).catch(() => caches.match(event.request).then(r => r || caches.match('/'))));
});
