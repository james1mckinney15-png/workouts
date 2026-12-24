// Bump VERSION on every release. Keeps a copy of the app on the phone for use with no signal.
const VERSION = 'wk-mh-12';
const OWN = /^wk-/;   // this app's caches; other apps on this github.io origin (Dobby, VibeCad) keep theirs
const FILES = ["LICENSES.txt", "app.css", "app.js", "body3d.js", "data-body.js", "data-exercises.js", "data-extra.js", "data-map.js", "dobby.js", "elf-lab.js", "engine.js", "figure.js", "fitlink.js", "food.js", "icon-180.png", "icon-192-maskable.png", "icon-192.png", "icon-48.png", "icon-512-maskable.png", "icon-512.png", "index.html", "link.js", "manifest.webmanifest", "pics-0.bin", "pics-1.bin", "pics-2.bin", "pics-3.bin", "pics-4.bin", "pics-5.bin", "pics-6.bin", "pics.js", "store.js", "sync.js", "ver.js", "wire.js"];
const WAIT = 2500;    // a page open waits this long for the network, then starts from the saved copy
let fastUntil = 0;    // while set, app code for this open also comes from the saved copy, so files never mix versions
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(['./'].concat(FILES).map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => OWN.test(k) && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data && e.data.type === 'version' && e.ports[0]) e.ports[0].postMessage(VERSION); }); // page's version label and Update ready notice (ver.js)
function save(req, r) { if (r && r.ok) { const c = r.clone(); caches.open(VERSION).then(ch => ch.put(req, c)); } return r; }
function saved(req) { return caches.match(req, { ignoreSearch: true }); }
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // the Google Sheet copy always goes to the network
  // App code (page, scripts, styles) comes from the network first so a phone never runs an old copy
  // (an old copy once dropped the install link's key); the saved copy is used with no signal or a slow one. Pictures stay cache-first.
  if (e.request.mode === 'navigate') {
    const net = fetch(e.request).then(r => save(e.request, r));
    e.waitUntil(net.catch(() => {}));
    e.respondWith(new Promise(done => {
      let over = false;
      const fromCache = () => saved(e.request).then(r => r || saved('./')).then(r => { if (r && !over) { over = true; fastUntil = Date.now() + 15000; done(r); } return r; });
      const t = setTimeout(fromCache, WAIT);
      net.then(r => { if (!over) { over = true; clearTimeout(t); fastUntil = 0; done(r); } })
        .catch(() => { clearTimeout(t); fromCache().then(r => { if (!r && !over) { over = true; done(new Response('<!doctype html><meta name=viewport content="width=device-width"><body style="font:16px system-ui;padding:24px;background:#f6f7f9">No signal. Open the app again when you have one.', { headers: { 'Content-Type': 'text/html' } })); } }); });
    }));
    return;
  }
  if (/\.(js|css|html|webmanifest)$/.test(u.pathname) || u.pathname.endsWith('/')) {
    if (Date.now() < fastUntil) {
      e.respondWith(saved(e.request).then(r => r || fetch(e.request).then(x => save(e.request, x))));
      e.waitUntil(fetch(e.request).then(x => save(e.request, x)).catch(() => {}));
      return;
    }
    e.respondWith(fetch(e.request).then(r => save(e.request, r)).catch(() => saved(e.request).then(r => r || saved('./'))));
    return;
  }
  e.respondWith(saved(e.request).then(r => r || fetch(e.request)));
});
