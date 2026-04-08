"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import { getAdsenseClientId } from "@/lib/adsense";

const COOKIE_CONSENT_KEY = "unifypdf_cookie_consent_v1";

export function DeferredAdsenseScript({ publisherId }: { publisherId?: string }) {
  const clientId = getAdsenseClientId(publisherId);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    if (!clientId) return;

    let cancelled = false;
    const maybeEnable = () => {
      if (cancelled) return;
      try {
        const accepted = window.localStorage.getItem(COOKIE_CONSENT_KEY) === "accepted";
        if (!accepted) return;
      } catch {
        return;
      }

      const schedule = () => {
        if (cancelled) return;
        setShouldLoad(true);
      };

      if ("requestIdleCallback" in window) {
        (window as Window & { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback?.(schedule);
      } else {
        globalThis.setTimeout(schedule, 1500);
      }
    };

    maybeEnable();
    window.addEventListener("storage", maybeEnable);
    window.addEventListener("unifypdf:cookie-consent-accepted", maybeEnable as EventListener);
    return () => {
      cancelled = true;
      window.removeEventListener("storage", maybeEnable);
      window.removeEventListener("unifypdf:cookie-consent-accepted", maybeEnable as EventListener);
    };
  }, [clientId]);

  if (!clientId || !shouldLoad) return null;

  return (
    <Script
      id="adsense-delayed-loader"
      async
      strategy="afterInteractive"
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${clientId}`}
      crossOrigin="anonymous"
    />
  );
}
