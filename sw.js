/* عامل خدمة المنصة — نسخة v4
   القاعدة: أي صفحة HTML بتتجاب من الشبكة الأول (no-store) عشان مفيش نسخة قديمة تفضل ظاهرة،
   والكاش بيُستخدم بس لو النت قطع. وأي نسخة جديدة من العامل بتاخد السيطرة فورًا وتعيد تحميل الصفحات المفتوحة. */
const CACHE_NAME = 'prep2-shell-v4';
const PRECACHE = ['./manifest.json', './icon.svg'];

self.__wasUpdate = false;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      self.__wasUpdate = keys.length > 0;           // فيه نسخة قديمة متخزنة ⇒ ده تحديث
    } catch (err) { self.__wasUpdate = false; }
    try {
      const c = await caches.open(CACHE_NAME);
      await c.addAll(PRECACHE.map(u => new Request(u, { cache: 'reload' })));
    } catch (err) { /* الملفات الثابتة مش أساسية */ }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)));
    } catch (err) {}
    try { await self.clients.claim(); } catch (err) {}
    if (self.__wasUpdate) {
      try {
        const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        cs.forEach(c => { try { c.navigate(c.url); } catch (err) {} });
      } catch (err) {}
    }
  })());
});

self.addEventListener('message', e => {
  if (e.data === 'skipWaiting' || (e.data && e.data.type === 'SKIP_WAITING')) self.skipWaiting();
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== location.origin) return;

  const isPage = req.mode === 'navigate' || req.destination === 'document' || url.pathname.endsWith('/') || url.pathname.endsWith('.html');

  if (isPage) {
    e.respondWith((async () => {
      try {
        const res = await fetch(req, { cache: 'no-store' });
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      } catch (err) {
        const hit = await caches.match(req, { ignoreSearch: true });
        return hit || new Response('<!doctype html><meta charset="utf-8"><p dir="rtl" style="font:16px system-ui;padding:24px">محتاج نت عشان تفتح المنصة.</p>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      }
    })());
    return;
  }

  e.respondWith((async () => {
    try {
      const res = await fetch(req);
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE_NAME).then(c => c.put(req, copy)).catch(() => {});
      }
      return res;
    } catch (err) {
      const hit = await caches.match(req, { ignoreSearch: true });
      if (hit) return hit;
      throw err;
    }
  })());
});
