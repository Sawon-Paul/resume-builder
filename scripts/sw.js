// Filled in by the build (see vite.config.ts).
const CACHE = 'resume-__VERSION__'
const FILES = __FILES__
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())))
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((ks) => Promise.all(ks.filter((k) => k.startsWith('resume-') && k !== CACHE).map((k) => caches.delete(k))))
  .then(() => self.clients.claim())))
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return
  const keep = (r) => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))) } return r }
  // The page itself: newest first, saved copy when offline. Everything else: saved copy first.
  e.respondWith(e.request.mode === 'navigate'
    ? fetch(e.request).catch(() => caches.match('./'))
    : caches.match(e.request).then((hit) => hit || fetch(e.request).then(keep)))
})
