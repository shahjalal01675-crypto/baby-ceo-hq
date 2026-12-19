const CACHE = "baby-ceo-city-3d-v3";
const ASSETS = [
  "./", "./index.html", "./styles.css", "./three.min.js",
  "./props3d.js", "./world3d.js", "./app.js", "./missions.js",
  "./manifest.json", "./icon-192.png", "./icon-512.png"
];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener("activate", () => self.clients.claim());
self.addEventListener("fetch", (e) => {
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).catch(() => caches.match("./index.html"))));
});
