/* قطرة حياة — عامل خدمة بسيط: الشبكة أولاً، والمخزن عند الانقطاع */
const CACHE = 'qh-v1';
const PRECACHE = ['/', '/search', '/guidelines'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).catch(() => undefined));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // لا نخزّن أي شيء خاص أو إداري
  if (/^\/(api|admin|profile|register|login)/.test(url.pathname)) return;

  const cacheable =
    req.mode === 'navigate' || url.pathname.startsWith('/_next/static/') || url.pathname.endsWith('.svg');
  if (!cacheable) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && (res.type === 'basic' || res.type === 'default')) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => undefined);
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('/'))),
  );
});
