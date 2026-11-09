"use client";

import { useEffect } from "react";

/** Registers /sw.js. In development it only handles notifications (no caching). */
export function ServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const url = process.env.NODE_ENV === "production" ? "/sw.js" : "/sw.js?dev=1";
    navigator.serviceWorker.register(url, { scope: "/", updateViaCache: "none" }).catch((e) => {
      console.warn("Service worker registration failed", e);
    });
  }, []);
  return null;
}

/** Ask the service worker to forget saved pages (call on sign-out). */
export function clearOfflineCache() {
  try {
    navigator.serviceWorker?.controller?.postMessage({ type: "clear-user-cache" });
  } catch {
    /* no service worker — nothing to clear */
  }
}
