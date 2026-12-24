// Responde desde la caché (rápido y sin conexión) y la actualiza en segundo plano:
// los cambios que publiques aparecen la siguiente vez que se abre la app.
var PREFIX = 'code39-', CACHE = PREFIX + 'v1';
var FILES = ['./', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png',
  './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf(PREFIX) === 0 && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  var key = req.mode === 'navigate' ? './' : req.url;
  var fresh = fetch(key, { cache: 'no-cache' }).then(function (res) {
    if (!res.ok || res.redirected) return res;
    var copy = res.clone();
    return caches.open(CACHE).then(function (c) { return c.put(key, copy); }).then(function () { return res; });
  });
  e.waitUntil(fresh.catch(function () {}));
  e.respondWith(caches.open(CACHE).then(function (c) { return c.match(key); })
    .then(function (hit) { return hit || fresh; }));
});
