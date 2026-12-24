// Bump VERSION on every release. Keeps a copy of the app on the phone for use with no signal.
const VERSION = 'wk-mh-3';
const FILES = ["LICENSES.txt", "app.css", "app.js", "body3d.js", "data-body.js", "data-exercises.js", "data-extra.js", "data-map.js", "dobby.js", "engine.js", "figure.js", "fitlink.js", "food.js", "icon-180.png", "icon-192.png", "icon-512-maskable.png", "icon-512.png", "index.html", "link.js", "manifest.webmanifest", "pics-0.bin", "pics-1.bin", "pics-2.bin", "pics-3.bin", "pics-4.bin", "pics-5.bin", "pics-6.bin", "pics.js", "store.js", "sync.js", "wire.js"];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(['./'].concat(FILES))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // the Google Sheet copy always goes to the network
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
