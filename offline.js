const cacheName = 'study-cas-5f351b6e7869ad9d';
const assets = ["./","./index.html","./workbench.css","./src/ui/app.mjs","./src/ui/editor.mjs","./src/ui/math-display.mjs","./src/ui/menus.mjs","./src/ui/templates.mjs","./src/statistics/distribution-tails.mjs","./src/statistics/distributions.mjs","./src/statistics/extra-distributions.mjs","./src/statistics/inference.mjs","./src/statistics/least-squares.mjs","./src/statistics/multiple-regression.mjs","./src/statistics/nonlinear-regression.mjs","./src/statistics/stat-calculations.mjs","./src/spreadsheet/data-workspace.mjs","./src/spreadsheet/data.mjs","./src/spreadsheet/sheet-regression.mjs","./src/spreadsheet/sheet-stats.mjs","./src/python/python-workspace.mjs","./src/python/python.mjs","./src/graphs/graph-workspace.mjs","./src/graphs/graph.mjs","./src/core/collections.mjs","./src/core/controls.mjs","./src/core/documents.mjs","./src/core/engine.mjs","./src/core/numbers.mjs","./src/core/parser.mjs","./src/core/session.mjs","./src/core/units.mjs","./src/core/values.mjs","./src/core/worker.mjs","./src/calculus/calculus.mjs","./src/calculus/numeric-functions.mjs","./src/calculus/trig-transforms.mjs","./src/algebra/complex-polynomial.mjs","./src/algebra/elementary-solver.mjs","./src/algebra/integer-polynomial.mjs","./src/algebra/linear-system.mjs","./src/algebra/numerical-solver.mjs","./src/algebra/numerical-system.mjs","./src/algebra/polynomial.mjs"];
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
