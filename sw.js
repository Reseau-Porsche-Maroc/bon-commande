/* Service worker : ouverture instantanée.
   La page est servie depuis la copie locale (si elle existe) et rafraîchie en arrière-plan ;
   si une nouvelle version arrive pendant que l'écran d'accès est affiché, la page se recharge d'elle-même. */
const CACHE = "bdc-v45";
const CORE = ["./", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const sig = r => (r.headers.get("etag") || "") + "|" + (r.headers.get("last-modified") || "") + "|" + (r.headers.get("content-length") || "");
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  if (u.pathname.indexOf("/visites/") >= 0) return;   // plateforme Suivi des visites : jamais servie depuis la copie de Gestion commerciale
  const isPage = r.mode === "navigate" || /\/(index\.html)?$/.test(u.pathname);
  const key = isPage ? "./" : r;
  e.respondWith(caches.open(CACHE).then(async c => {
    const cached = await c.match(key);
    const net = fetch(r, { cache: "no-cache" }).then(async res => {
      if (res.ok) {
        const changed = cached && sig(cached) !== sig(res);
        await c.put(key, res.clone());
        if (isPage && changed) (await self.clients.matchAll()).forEach(cl => cl.postMessage({ type: "bdc-updated" }));
      }
      return res;
    });
    if (cached) { e.waitUntil(net.catch(() => {})); return cached; }
    return net.catch(() => caches.match("./"));
  }));
});
