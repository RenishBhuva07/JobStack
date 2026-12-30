/* JobStack Native Service Worker (Generated at build time) */

const CACHE_PREFIX = "jobstack-precache-";
const META_CACHE_NAME = "jobstack-sw-meta-v1";
const META_ACTIVE_KEY = "/__active_precache__";
const CACHE_NAME = "__PRECACHE_VERSION__";
const PRECACHE_URLS = __PRECACHE_URLS__;
const PRECACHE_SET = new Set(PRECACHE_URLS);
const KNOWN_ROUTES = new Set(["/", "/tools", "/submit", "/index.html"]);

function isHtmlAsset(urlPath) {
  return urlPath === "/" || urlPath.endsWith(".html");
}

function isValidCacheResponse(response, urlPath) {
  if (!response || !response.ok || response.redirected) {
    return false;
  }
  if (response.type !== "basic") {
    return false;
  }
  const contentType = (response.headers.get("content-type") || "").toLowerCase();
  if (!isHtmlAsset(urlPath) && contentType.includes("text/html")) {
    return false;
  }
  return true;
}

self.addEventListener("install", (event) => {
  const isFirstInstall = !self.registration.active;

  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        for (const url of PRECACHE_URLS) {
          const response = await fetch(new Request(url, { cache: "reload" }));
          if (!isValidCacheResponse(response, url)) {
            throw new Error(`Invalid precache response for ${url}: ${response.status}`);
          }
          await cache.put(url, response);
        }
        if (isFirstInstall) {
          await self.skipWaiting();
        }
      } catch (err) {
        await caches.delete(CACHE_NAME);
        throw err;
      }
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const metaCache = await caches.open(META_CACHE_NAME);
      const prevRes = await metaCache.match(META_ACTIVE_KEY);
      const prevActiveCache = prevRes ? (await prevRes.text()).trim() : null;

      const keys = await caches.keys();
      const keepSet = new Set([CACHE_NAME, META_CACHE_NAME]);
      if (prevActiveCache && prevActiveCache.startsWith(CACHE_PREFIX)) {
        keepSet.add(prevActiveCache);
      }

      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && !keepSet.has(key))
          .map((key) => caches.delete(key)),
      );

      await metaCache.put(META_ACTIVE_KEY, new Response(CACHE_NAME));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (!event.data) return;
  if (event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  } else if (event.data.type === "GET_VERSION" && event.ports && event.ports[0]) {
    event.ports[0].postMessage({ version: CACHE_NAME });
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET" || request.headers.has("range")) {
    return;
  }

  const url = new URL(request.url);
  if (
    url.origin !== self.location.origin ||
    (url.protocol !== "http:" && url.protocol !== "https:") ||
    url.pathname === "/sw.js" ||
    url.pathname.startsWith("/api/")
  ) {
    return;
  }

  // Handle SPA internal navigations
  if (request.mode === "navigate") {
    const normalizedPath = url.pathname.replace(/\/+$/, "") || "/";
    if (!KNOWN_ROUTES.has(normalizedPath)) {
      return;
    }

    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const cachedShell = await cache.match("/index.html");
        if (cachedShell) {
          return cachedShell;
        }

        try {
          const networkResponse = await fetch(request);
          if (isValidCacheResponse(networkResponse, "/index.html")) {
            await cache.put("/index.html", networkResponse.clone());
          }
          return networkResponse;
        } catch {
          const offlineFallback =
            (await cache.match("/offline.html")) ||
            (await caches.match("/offline.html"));
          if (offlineFallback) {
            return offlineFallback;
          }
          return new Response("Offline", {
            status: 503,
            statusText: "Service Unavailable",
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          });
        }
      })(),
    );
    return;
  }

  // Handle known precached static assets (and old hashed /assets/* from 1 retained previous cache)
  if (PRECACHE_SET.has(url.pathname) || url.pathname.startsWith("/assets/")) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const cachedAsset = await cache.match(url.pathname);
        if (cachedAsset) {
          return cachedAsset;
        }

        if (!PRECACHE_SET.has(url.pathname)) {
          const fallbackCached = await caches.match(url.pathname);
          if (fallbackCached) {
            return fallbackCached;
          }
        }

        const networkResponse = await fetch(request);
        if (PRECACHE_SET.has(url.pathname) && isValidCacheResponse(networkResponse, url.pathname)) {
          await cache.put(url.pathname, networkResponse.clone());
        }
        return networkResponse;
      })(),
    );
  }
});
