// Filled in by the build (see vite.config.ts).
const CACHE = 'resume-0e443955ad'
const FILES = ["./","./icon.svg","./manifest.webmanifest","./assets/pdf.worker.min-CIqJB0yW.mjs","./assets/eb-garamond-latin-400-italic-CDFyLPXJ.woff","./assets/eb-garamond-latin-400-normal-maQnHeKB.woff","./assets/eb-garamond-latin-700-normal-DcHu0PDI.woff","./assets/ibm-plex-sans-latin-700-normal-Bth3BMcD.woff","./assets/ibm-plex-sans-latin-400-normal-CYLoc0-x.woff","./assets/ibm-plex-sans-latin-400-italic-CsGl1sm0.woff","./assets/inter-latin-400-italic-BmFrN47l.woff","./assets/inter-latin-400-normal-CyCys3Eg.woff","./assets/inter-latin-700-normal-BLAVimhd.woff","./assets/lato-latin-400-italic-DL5fBv-7.woff","./assets/lato-latin-400-normal-B11PyLys.woff","./assets/lato-latin-700-normal-DAdL7O4w.woff","./assets/source-sans-3-latin-400-italic-V6AhVXnr.woff","./assets/source-sans-3-latin-400-normal-RR2C27NP.woff","./assets/source-sans-3-latin-700-normal-B-h9tW5h.woff","./assets/source-serif-4-latin-400-italic-DZulBB6l.woff","./assets/source-serif-4-latin-400-normal-C1O10bxN.woff","./assets/source-serif-4-latin-700-normal-C30JPKlG.woff","./assets/hanken-grotesk-latin-wght-normal-CaVRRdDk.woff2","./assets/hanken-grotesk-vietnamese-wght-normal-CHiFlh_0.woff2","./assets/hanken-grotesk-latin-ext-wght-normal-Dg-wlmqe.woff2","./assets/index-CtBB05Oy.css","./assets/index-RmXQgZbi.js","./assets/Editor-CMYz3Ixa.js","./assets/index-FMRAqmSj.js","./assets/pdf-SBKEsNw3.js","./assets/office-CIhPHqGr.js","./assets/text-BugKmaak.js","./assets/docx-CseS_PA7.js","./assets/odt-DIJAJ9sn.js","./assets/jszip.min-C5MMp8ak.js","./assets/_commonjs-dynamic-modules-TDtrdbi3.js","./assets/letter-DSSGMOjX.js","./assets/index-CrwJrrUU.js","./assets/text-casIkxIQ.js"]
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
