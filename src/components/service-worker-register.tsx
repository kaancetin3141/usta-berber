"use client";

import { useEffect } from "react";

/** PWA service worker kaydı (yalnızca üretimde). */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        /* sessizce geç: SW olmadan da site çalışır */
      });
    }
  }, []);
  return null;
}
