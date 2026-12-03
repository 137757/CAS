const cacheName = 'study-cas-BUILD_ID';
const assets = BUILD_FILES;
const urls = new Set(assets.map(path => new URL(path, self.registration.scope).href));
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await Promise.all([...urls].map(async url => {
      const versioned = new URL(url);
      versioned.searchParams.set('build', cacheName);
      const response = await fetch(versioned, { cache: 'reload' });
      if (!response.ok) throw new Error('Could not cache ' + url);
      await cache.put(url, response);
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key =>
    key.startsWith('study-cas-') && key !== cacheName).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.mode === 'navigate') url.search = '';
  if (request.method !== 'GET' || !urls.has(url.href)) return;
  event.respondWith((async () => {
    let response;
    try {
      response = await fetch(request, { cache: 'no-cache' });
      if (response.ok) return response;
    } catch { /* The precache serves the installed release while offline. */ }
    const cached = await caches.match(url.href, { cacheName });
    return cached ?? response ?? Response.error();
  })());
});
