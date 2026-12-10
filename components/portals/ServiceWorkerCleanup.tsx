"use client";

import { useEffect } from "react";

/**
 * Ensures any previously installed desktop PWA with a legacy Service Worker
 * (which cached portal 307 redirects) is cleanly upgraded and purged.
 */
export function ServiceWorkerCleanup() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    const cleanup = async () => {
      try {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(
          registrations.map(async (reg) => {
            // Update to latest safe v3 sw.js so it clears legacy caches
            await reg.update().catch(() => {});
          })
        );

        if ("caches" in window) {
          const keys = await caches.keys();
          await Promise.all(
            keys
              .filter((k) => k.startsWith("the-benedictine-academy-"))
              .map((k) => caches.delete(k))
          );
        }
      } catch {
        // Non-fatal in restricted browser contexts
      }
    };

    cleanup();
  }, []);

  return null;
}
