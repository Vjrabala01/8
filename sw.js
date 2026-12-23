// NYXEN service worker: caches static files only. Orders, clicks and commissions are never cached.
const CACHE = "nyxen-static-v3";
const FILES = ["/8/", "/8/index.html", "/8/affiliate.html", "/8/admin.html",
  "/8/manifest.json", "/8/affiliate-manifest.json", "/8/admin-manifest.json", "/8/icon.png", "/8/icon.svg"];

self.addEventListener("install", event => {
  // Added one by one so a single missing file does not stop the others
  event.waitUntil(caches.open(CACHE).then(cache => Promise.all(FILES.map(file => cache.add(file).catch(() => {})))));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key.startsWith("nyxen-") && key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  // Firebase and other sites are left alone, so live data always comes from the network
  if (event.request.method !== "GET" || url.origin !== self.location.origin || !FILES.includes(url.pathname)) return;
  event.respondWith(
    fetch(event.request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE).then(cache => cache.put(url.pathname, copy)));
      }
      return response;
    }).catch(async () => (await caches.match(url.pathname)) || Response.error())
  );
});
