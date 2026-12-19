/* Suivi des visites : la page est toujours rechargée depuis le réseau (dernière version) ; copie locale seulement hors connexion.
   Les données (script Google) ne sont jamais mises en cache. */
const CACHE = "vis-v1";
const CORE = ["./", "./manifest.webmanifest", "./lib/jszip.min.js", "./lib/pptxgen.min.js", "./lib/wm_footer.png", "./lib/wm_title.png", "./lib/ppt_collage.jpg", "../icon-192.png", "../icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("vis-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  const isPage = r.mode === "navigate";
  e.respondWith(fetch(r, { cache: "no-cache" }).then(res => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then(k => k.put(isPage ? "./" : r, c)); } return res; })
    .catch(() => caches.match(isPage ? "./" : r)));
});
