// Silent Shell — offline support.
// The page itself is fetched from the network first (so a new upload reaches players at once) and falls back to the
// saved copy when offline. Models, textures and sounds are saved the first time they load and then read from the phone.
// After changing any model/texture/sound file, raise VERSION so players download the new files.
const VERSION = 'ss-v1';
const CORE = ['./', 'index.html', 'manifest.json', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const page = req.mode === 'navigate' || (url.origin === location.origin && /\/(index\.html)?$/.test(url.pathname));
  if (page) {
    e.respondWith(fetch(req).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(VERSION).then((c) => c.put('index.html', cp)); } return r; })
      .catch(() => caches.match('index.html')));
    return;
  }
  // everything else (game files, fonts, the online-play library): saved copy first, network the first time
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => {
    if (r.ok || r.type === 'opaque') {
      const cp = r.clone(), m = /\/(data|menu|rw|rw\/m|ast)\/([a-z0-9_]+)\.[0-9a-f]{8,10}\.(json|webp|mp3|bin)$/.exec(url.pathname);
      caches.open(VERSION).then(async (c) => {
        await c.put(req, cp);
        // data/<name>.<hash>.json, menu/, rw/ and ast/ <name>.<hash>.<ext>: a changed file has a new name, so the copy it replaces can go
        if (m) for (const k of await c.keys()) if (k.url !== req.url && new RegExp('/' + m[1] + '/' + m[2] + '\\.[0-9a-f]{8,10}\\.' + m[3] + '$').test(k.url)) c.delete(k);
      }).catch(() => { });
    }
    return r;
  })));
});
