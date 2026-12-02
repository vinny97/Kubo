const CACHE = "kubo-shell-v4";
const SHELL = ["/", "/index.html", "/dashboard.html", "/dashboard.js", "/onboarding.html", "/style.css", "/sidebar.js", "/panels.css", "/shop.css", "/integrations.css", "/drawer.css", "/boardui.css", "/select.css", "/onboarding.js", "/kubo.svg"];

self.addEventListener("install", (event) => event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL))));
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request).then((response) => {
    if (response.ok && new URL(event.request.url).pathname.startsWith("/")) caches.open(CACHE).then((cache) => cache.put(event.request, response.clone()));
    return response;
  })));
});
