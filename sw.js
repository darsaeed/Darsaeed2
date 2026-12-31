const CACHE_NAME = "dar-saeed-portal-v2";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.hostname.includes("firebaseio.com") || url.hostname.includes("googleapis.com") || url.hostname.includes("identitytoolkit")) {
    return;
  }
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req).then((cached) => cached || caches.match("./index.html")))
    );
  }
});

// Background Push Notification Handler (ready for FCM / Web Push)
self.addEventListener("push", (event) => {
  let payload = { title: "مدرسة دار سعيد الخيرية", body: "لديك تنبيه جديد في البوابة المدرسية", url: "./index.html" };
  try {
    if (event.data) {
      const json = event.data.json();
      payload = {
        title: json.title || (json.notification && json.notification.title) || payload.title,
        body: json.body || (json.notification && json.notification.body) || payload.body,
        url: json.url || (json.data && json.data.url) || "./index.html"
      };
    }
  } catch (e) {
    try { payload.body = event.data.text() || payload.body; } catch (_) {}
  }
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: "./icon-192.png",
      badge: "./icon-192.png",
      dir: "rtl",
      lang: "ar",
      silent: false,
      renotify: true,
      requireInteraction: true,
      tag: "dar-saeed-alert-" + Date.now(),
      vibrate: [200, 100, 200, 100, 200],
      data: { url: payload.url }
    })
  );
});

// Allow open page to trigger OS notification through Service Worker
self.addEventListener("message", (event) => {
  const d = event.data || {};
  if (d.type === "SHOW_NOTIF") {
    event.waitUntil(
      self.registration.showNotification(d.title || "مدرسة دار سعيد الخيرية", {
        body: d.body || "",
        icon: "./icon-192.png",
        badge: "./icon-192.png",
        dir: "rtl",
        lang: "ar",
        silent: false,
        renotify: true,
        requireInteraction: true,
        tag: d.tag || ("dar-saeed-local-" + Date.now()),
        vibrate: [200, 100, 200],
        data: { url: d.url || "./index.html" }
      })
    );
  }
});

// Clicking notification opens/focuses the portal
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "./index.html";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientsArr) => {
      for (const client of clientsArr) {
        if ("focus" in client) {
          client.focus();
          return;
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
    })
  );
});
