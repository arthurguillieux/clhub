// Minimal hand-rolled service worker — no Workbox, no next-pwa. The only
// goal (per docs/01-produit.md §3.4 Lot 3) is that a page you've already
// visited stays readable with no network, and that any other page says so
// plainly (offline.html). Everything else falls through to the network.
const CACHE_NAME = "clhub-v2";
// Shown when a page that was never opened is asked for without network.
const OFFLINE_PAGE = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.add(OFFLINE_PAGE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Never cache auth/API responses — they're session-specific and can change
  // underneath a stale cache in ways that matter (e.g. sign-out).
  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached ?? caches.match(OFFLINE_PAGE))),
    );
    return;
  }

  // Static assets (_next/static, icons, uploaded photos): cache-first, since
  // these are either content-hashed or rarely change.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || url.pathname.startsWith("/uploads/")) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ??
          fetch(request).then((response) => {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            return response;
          }),
      ),
    );
  }
});

// Notifications on the phone (see src/core/notifications/push.ts): show them, and open the page
// they talk about when tapped — in the app's window if it's open, a new one otherwise.
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "LE CLHUB", {
      body: data.body || "",
      icon: "/icons/icon-192.png",
      // Android draws it in the status bar: a white silhouette on transparent, not the colour icon.
      badge: "/icons/badge-hub-96.png",
      tag: data.tag,
      data: { url: data.url || "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || "/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      for (const w of windows) {
        if ("focus" in w && new URL(w.url).origin === self.location.origin) {
          return w.focus().then((focused) => ("navigate" in focused ? focused.navigate(url) : focused));
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
