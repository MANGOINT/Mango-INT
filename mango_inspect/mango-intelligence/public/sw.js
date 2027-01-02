const CACHE = 'mango-intelligence-v5';
const APP_SHELL = '/';
const STATIC_PREFIX = '/_next/static/';

self.addEventListener('message', event => {\n  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();\n});\n\nself.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    try { await cache.add(APP_SHELL); } catch { /* La primera instalación requiere conexión. */ }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('mango-intelligence-') && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.searchParams.has('access_token') || url.hash.includes('access_token')) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/auth/') || url.pathname.startsWith('/rest/') || url.pathname.startsWith('/storage/')) return;

  if (url.pathname.startsWith(STATIC_PREFIX)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch (error) {
        throw error;
      }
    })());
    return;
  }

  if (request.mode === 'navigate' && (url.pathname === '/' || url.pathname === '')) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(APP_SHELL, response.clone());
        return response;
      } catch {
        const cached = await cache.match(APP_SHELL);
        return cached || new Response('Mango está sin conexión y todavía no hay una versión guardada en este dispositivo.', {status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
      }
    })());
  }
});
