/* Service worker المنصة — نفس فكرة عامل الخدمة الأصلي، لكن بيخدم صفحتين
   (الواجهة وصفحة العلوم) وبيجيب الجديد من الشبكة الأول عشان المحتوى ما يقدمش. */
const CACHE_NAME = 'prep2-platform-v2';
const ASSETS = ['./', './index.html', './science.html', './manifest-platform.json', './icon-platform.svg', './science/index.html', './science/manifest.json', './science/icon.svg'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' }))).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  e.respondWith(
    fetch(req)
      .then(res => {
        const copy = res.clone();
        caches.open(CACHE_NAME).then(c => c.put(req, copy)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
  );
});
