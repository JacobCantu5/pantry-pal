/* Pantry Pal service worker: offline viewing + push notifications.
 *
 * - Static assets (/_next/static, /icons): cache-first.
 * - App pages (Kitchen, Shopping, Recipes, Plan): network-first; the last copy you
 *   saw is shown when you're offline.
 * - Never caches auth, API or login traffic.
 * - In development (registered with ?dev=1) it doesn't touch requests at all.
 */
const VERSION = "v1";
const STATIC_CACHE = `pp-static-${VERSION}`;
const PAGE_CACHE = `pp-pages-${VERSION}`;
const OFFLINE_URL = "/offline";
const DEV = new URL(self.location.href).searchParams.get("dev") === "1";
const APP_PAGES = ["/pantry", "/shopping", "/recipes", "/plan", "/settings"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((c) => c.addAll([OFFLINE_URL, "/icons/icon-192.png", "/icons/badge-72.png"]))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.endsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function isAppPage(url) {
  return APP_PAGES.some((p) => url.pathname === p || url.pathname.startsWith(`${p}/`));
}

async function networkFirst(request) {
  const cache = await caches.open(PAGE_CACHE);
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const response = await fetch(request, { signal: controller.signal });
    clearTimeout(timer);
    // Only keep real pages (not redirects to /login).
    if (response.ok && !response.redirected) cache.put(request, response.clone());
    return response;
  } catch {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    return (await caches.match(OFFLINE_URL)) || new Response("You're offline.", { status: 503 });
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) (await caches.open(STATIC_CACHE)).put(request, response.clone());
  return response;
}

self.addEventListener("fetch", (event) => {
  if (DEV) return;
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (/^\/(api|auth|login)\b/.test(url.pathname)) return;

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(cacheFirst(request));
    return;
  }
  if (request.mode === "navigate") {
    if (isAppPage(url)) {
      event.respondWith(networkFirst(request));
    } else {
      event.respondWith(
        fetch(request).catch(async () => (await caches.match(OFFLINE_URL)) || Response.error()),
      );
    }
  }
});

// Signing out clears saved pages so the next person on this device can't see them.
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "clear-user-cache") {
    event.waitUntil(caches.delete(PAGE_CACHE));
  }
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data && event.data.text() };
  }
  const title = data.title || "Pantry Pal";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "Something in your kitchen needs using soon.",
      icon: "/icons/icon-192.png",
      badge: "/icons/badge-72.png",
      tag: data.tag || "pantry-pal",
      renotify: Boolean(data.tag),
      data: { url: data.url || "/pantry" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || "/pantry", self.location.origin);
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if (new URL(client.url).origin === target.origin && "focus" in client) {
          client.navigate(target.href);
          return client.focus();
        }
      }
      return self.clients.openWindow(target.href);
    }),
  );
});
