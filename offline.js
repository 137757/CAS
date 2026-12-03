const cacheName = 'study-cas-5776588ef6351be8';
const assets = ["./","./index.html","./workbench.css","./src/app.mjs","./src/calculus.mjs","./src/collections.mjs","./src/complex-math.mjs","./src/complex-polynomial.mjs","./src/controls.mjs","./src/distributions.mjs","./src/documents.mjs","./src/editor.mjs","./src/elementary-solver.mjs","./src/engine.mjs","./src/graph-workspace.mjs","./src/graph.mjs","./src/integer-polynomial.mjs","./src/linear-system.mjs","./src/math-display.mjs","./src/menus.mjs","./src/numbers.mjs","./src/numeric-functions.mjs","./src/numerical-solver.mjs","./src/numerical-system.mjs","./src/parser.mjs","./src/polynomial.mjs","./src/session.mjs","./src/templates.mjs","./src/units.mjs","./src/values.mjs","./src/worker.mjs"];
const urls = new Set(assets.map(path => new URL(path, self.registration.scope).href));
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(assets)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key =>
    key.startsWith('study-cas-') && key !== cacheName).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !urls.has(event.request.url)) return;
  event.respondWith(caches.open(cacheName).then(async cache => (await cache.match(event.request)) ?? fetch(event.request)));
});
