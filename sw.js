// Filled in by the build (see vite.config.ts).
const CACHE = 'resume-196fc7ba70'
const FILES = ["./","./icon.svg","./manifest.webmanifest","./assets/pdf.worker.min-CIqJB0yW.mjs","./assets/eb-garamond-latin-400-italic-CDFyLPXJ.woff","./assets/eb-garamond-latin-700-normal-DcHu0PDI.woff","./assets/eb-garamond-latin-400-normal-maQnHeKB.woff","./assets/ibm-plex-sans-latin-400-italic-CsGl1sm0.woff","./assets/ibm-plex-sans-latin-400-normal-CYLoc0-x.woff","./assets/ibm-plex-sans-latin-700-normal-Bth3BMcD.woff","./assets/inter-latin-400-italic-BmFrN47l.woff","./assets/inter-latin-400-normal-CyCys3Eg.woff","./assets/inter-latin-700-normal-BLAVimhd.woff","./assets/lato-latin-400-italic-DL5fBv-7.woff","./assets/lato-latin-400-normal-B11PyLys.woff","./assets/lato-latin-700-normal-DAdL7O4w.woff","./assets/source-sans-3-latin-400-normal-RR2C27NP.woff","./assets/source-sans-3-latin-400-italic-V6AhVXnr.woff","./assets/source-sans-3-latin-700-normal-B-h9tW5h.woff","./assets/source-serif-4-latin-400-italic-DZulBB6l.woff","./assets/source-serif-4-latin-400-normal-C1O10bxN.woff","./assets/source-serif-4-latin-700-normal-C30JPKlG.woff","./assets/hanken-grotesk-latin-ext-wght-normal-Dg-wlmqe.woff2","./assets/hanken-grotesk-vietnamese-wght-normal-CHiFlh_0.woff2","./assets/hanken-grotesk-latin-wght-normal-CaVRRdDk.woff2","./assets/index-ziYy1vT2.css","./assets/index-tdiPVtvP.js","./assets/bn-CB0w5BFf.js","./assets/Editor-75KJ42do.js","./assets/index-FMRAqmSj.js","./assets/pdf-PWd92f-F.js","./assets/office-0uExvrLE.js","./assets/table-Di36Rns0.js","./assets/text-CcBRsX8e.js","./assets/render-BbBtd0az.js","./assets/docx-LcM8P3l2.js","./assets/Document-DuSqiDCv.js","./assets/odt-D7XkYxjl.js","./assets/jszip.min-AdXsFydo.js","./assets/_commonjs-dynamic-modules-TDtrdbi3.js","./assets/fonts-BdNkUx63.js","./assets/letter-CsKbenEP.js","./assets/index-CrwJrrUU.js","./assets/text-CGobANQu.js","./assets/spell.worker-DZ0EuuQ3.js"]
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
