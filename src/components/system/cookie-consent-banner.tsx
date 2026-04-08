"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const COOKIE_CONSENT_KEY = "unifypdf_cookie_consent_v1";

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const accepted = window.localStorage.getItem(COOKIE_CONSENT_KEY);
      setVisible(accepted !== "accepted");
    } catch {
      setVisible(true);
    }
  }, []);

  const acceptCookies = () => {
    try {
      window.localStorage.setItem(COOKIE_CONSENT_KEY, "accepted");
      window.dispatchEvent(new Event("unifypdf:cookie-consent-accepted"));
    } catch {
      // Ignore storage failures and just dismiss in-session.
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-x-4 bottom-4 z-[115] sm:inset-x-auto sm:bottom-6 sm:right-6 sm:max-w-sm">
      <div className="rounded-2xl border border-gray-200 bg-white/95 p-4 shadow-2xl backdrop-blur">
        <p className="text-sm font-semibold text-gray-900">We use essential cookies</p>
        <p className="mt-2 text-xs leading-5 text-gray-600">
          We use cookies for login, security, and basic preferences so the tools work properly.
          Learn more in our{" "}
          <Link href="/cookie-policy" className="font-semibold text-brand-primary hover:underline">
            Cookie Policy
          </Link>
          .
        </p>
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={acceptCookies}
            className="rounded-xl bg-gradient-to-r from-brand-primary to-brand-secondary px-4 py-2 text-sm font-semibold text-white"
          >
            Accept
          </button>
          <button
            type="button"
            onClick={() => setVisible(false)}
            className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
