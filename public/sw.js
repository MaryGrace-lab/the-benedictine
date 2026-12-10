// The Benedictine Academy — Safe Service Worker (v3)
// Purges legacy v1/v2 caches that cached HTTP 307 portal auth redirects
// and NEVER intercepts authenticated portals, APIs, RSC payloads, or redirects.

const CACHE_PREFIX = "the-benedictine-academy-";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // Purge all legacy caches that could hold stale HTML or redirected responses
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) || key.includes("benedictine"))
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

// Intentionally do NOT cache or intercept portal navigations, APIs, or redirects.
// Letting the browser handle network requests directly prevents "Page could not load"
// errors from cached 307 redirects, stale RSC payloads, and auth cookie mismatches.
self.addEventListener("fetch", () => {
  // Pass-through to browser network stack
});
