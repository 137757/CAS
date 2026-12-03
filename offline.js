const cacheName = 'study-cas-2c913ec21f147f9b';
const assets = ["./","./index.html","./workbench.css","./src/app.mjs","./src/calculus.mjs","./src/collections.mjs","./src/complex-math.mjs","./src/complex-polynomial.mjs","./src/controls.mjs","./src/distributions.mjs","./src/documents.mjs","./src/editor.mjs","./src/elementary-solver.mjs","./src/engine.mjs","./src/graph-workspace.mjs","./src/graph.mjs","./src/integer-polynomial.mjs","./src/linear-system.mjs","./src/math-display.mjs","./src/menus.mjs","./src/numbers.mjs","./src/numeric-functions.mjs","./src/numerical-solver.mjs","./src/numerical-system.mjs","./src/parser.mjs","./src/polynomial.mjs","./src/session.mjs","./src/templates.mjs","./src/units.mjs","./src/values.mjs","./src/worker.mjs"];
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
