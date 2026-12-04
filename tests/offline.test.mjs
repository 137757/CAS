import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const worker = await readFile(new URL('../scripts/offline.js', import.meta.url), 'utf8');
const site = 'https://study-cas.test/CAS/';

function serviceWorker(network) {
  const listeners = new Map(), installed = [];
  const context = {
    BUILD_ID: 'test',
    BUILD_FILES: ['./', './src/ui/app.mjs'],
    Request, Response, URL,
    self: {
      registration: { scope: site },
      addEventListener: (type, listener) => listeners.set(type, listener),
      skipWaiting: () => {},
    },
    caches: {
      open: async () => ({ put: async (url, response) => installed.push([url, await response.text()]) }),
      match: async url => url === site ? new Response('installed page') : undefined,
    },
    fetch: network,
  };
  runInNewContext(worker, context);
  return {
    installed,
    install() {
      let completion;
      listeners.get('install')({ waitUntil: promise => { completion = promise; } });
      return completion;
    },
    fetch(url, mode = 'navigate') {
      let response;
      listeners.get('fetch')({
        request: { url, mode, method: 'GET' },
        respondWith: promise => { response = promise; },
      });
      return response;
    },
  };
}

test('the service worker refreshes the entire precache when a release installs', async () => {
  const instance = serviceWorker(async (url, options) => {
    assert.equal(url.searchParams.get('build'), 'study-cas-BUILD_ID');
    assert.equal(options.cache, 'reload');
    return new Response(url.pathname);
  });
  await instance.install();
  assert.deepEqual(instance.installed.sort(), [[site, '/CAS/'], [site + 'src/ui/app.mjs', '/CAS/src/ui/app.mjs']]);
});

test('the service worker prefers the online release and falls back offline', async () => {
  let online = true;
  const instance = serviceWorker(async (request, options) => {
    assert.equal(options.cache, 'no-cache');
    if (!online) throw new TypeError('Offline');
    return new Response('current release');
  });
  assert.equal(await (await instance.fetch(site)).text(), 'current release');
  assert.equal(await (await instance.fetch(site + 'src/ui/app.mjs', 'cors')).text(), 'current release');
  online = false;
  assert.equal(await (await instance.fetch(site + '?refresh')).text(), 'installed page');
  assert.equal(instance.fetch('https://study-cas.test/other/'), undefined);
});
