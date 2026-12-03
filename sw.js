const CACHE = 'bass-theory-v2';
const APP_FILES = ['./','./index.html','./app.js','./phase1.js','./manifest.json','./icon-192.png','./icon-512.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(APP_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('bass-theory-') && name !== CACHE).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    if (event.request.mode === 'navigate') {
      try {
        const networkResponse = await fetch(event.request);
        const cache = await caches.open(CACHE);
        await cache.put('./index.html', networkResponse.clone());
        return networkResponse;
      } catch (error) {
        return await caches.match('./index.html') || new Response('Bass Theory Academy ist offline nicht verfügbar.', {status: 503, headers: {'Content-Type': 'text/plain; charset=utf-8'}});
      }
    }

    const cached = await caches.match(event.request);
    if (cached) return cached;

    try {
      const networkResponse = await fetch(event.request);
      if (networkResponse.ok) {
        const cache = await caches.open(CACHE);
        await cache.put(event.request, networkResponse.clone());
      }
      return networkResponse;
    } catch (error) {
      return new Response('Offline-Inhalt nicht verfügbar.', {status: 503, headers: {'Content-Type': 'text/plain; charset=utf-8'}});
    }
  })());
});
