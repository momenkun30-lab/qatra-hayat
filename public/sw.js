/* قطرة حياة — عامل خدمة بسيط: الشبكة أولاً، والمخزن عند الانقطاع */
const CACHE = 'qh-v2';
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
  if (/^\/(api|admin|profile|register|login|requests)/.test(url.pathname)) return;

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

/* إشعارات طلبات الدم */
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { title: 'قطرة حياة', body: event.data ? event.data.text() : '' };
  }
  const url = typeof data.url === 'string' && data.url.startsWith('/') ? data.url : '/requests';
  event.waitUntil(
    self.registration.showNotification(data.title || 'طلب دم جديد', {
      body: data.body || '',
      icon: '/brand/notify-icon.png',
      badge: '/brand/notify-badge.png',
      dir: 'rtl',
      lang: 'ar',
      tag: data.tag || 'qh-request',
      renotify: true,
      requireInteraction: true,
      vibrate: [180, 80, 180],
      data: { url },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/requests';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if (new URL(c.url).origin === self.location.origin && 'focus' in c) {
          c.navigate(url);
          return c.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
