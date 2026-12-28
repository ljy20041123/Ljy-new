// Cache this portfolio only. Change the version when updating its artwork.
const prefix = 'ljy-new-portfolio-';
const version = prefix + 'reading-2';
const root = new URL('./', self.location.href);
const home = new URL('index.html', root).href;
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    await cache.add(new Request(home, {cache:'reload'}));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== version) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== root.origin) return;
  if (req.mode === 'navigate' && [root.pathname, new URL(home).pathname].includes(url.pathname)) {
    const cache = caches.open(version);
    const saved = cache.then(c => c.match(home));
    const fresh = fetch(req, {cache:'no-cache'}).then(async res => {
      if (res.ok && res.headers.get('content-type')?.includes('text/html')) {
        const c = await cache;
        await c.put(home, res.clone()).catch(() => {});
      }
      return res;
    });
    event.waitUntil(fresh.then(() => {}, () => {}));
    event.respondWith(saved.then(hit => hit || fresh).catch(() => fresh));
    return;
  }
  if (!url.pathname.startsWith(root.pathname + 'assets/') || !url.pathname.endsWith('.webp') || url.search) return;
  let write;
  const response = (async () => {
    const cache = await caches.open(version);
    const hit = await cache.match(req);
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok) write = cache.put(req, res.clone()).catch(() => {});
    return res;
  })();
  event.respondWith(response);
  event.waitUntil(response.then(() => write, () => {}));
});
