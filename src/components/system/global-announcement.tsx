"use client";

import { useEffect, useMemo, useState } from "react";
import { BellRing, X } from "lucide-react";

type Announcement = {
  id: string;
  title: string;
  body: string;
  type: "INFO" | "WARNING" | "SUCCESS" | "CRITICAL";
  endsAt?: string | null;
};

type InAppNotification = {
  id: string;
  subject: string;
  body: string;
  createdAt: string;
};

const typeClasses: Record<Announcement["type"], string> = {
  INFO: "bg-blue-50 text-blue-900 border-blue-200",
  WARNING: "bg-amber-50 text-amber-900 border-amber-200",
  SUCCESS: "bg-emerald-50 text-emerald-900 border-emerald-200",
  CRITICAL: "bg-rose-50 text-rose-900 border-rose-200",
};

const DISMISS_STORAGE_KEY = "unifypdf-dismissed-v2";
const IN_APP_AUTO_HIDE_MS = 9000;
const IN_APP_DISMISS_DAYS = 7;
const ANNOUNCEMENT_DISMISS_DAYS = 7;

type DismissMap = Record<string, number>;

function loadDismissed(): DismissMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(DISMISS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as DismissMap;
    if (!parsed || typeof parsed !== "object") return {};
    const now = Date.now();
    const valid: DismissMap = {};
    for (const [key, expiry] of Object.entries(parsed)) {
      if (Number.isFinite(expiry) && expiry > now) valid[key] = expiry;
    }
    return valid;
  } catch {
    return {};
  }
}

function saveDismissed(map: DismissMap) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(DISMISS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage failures.
  }
}

export function GlobalAnnouncement() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [inAppItems, setInAppItems] = useState<InAppNotification[]>([]);
  const [dismissedMap, setDismissedMap] = useState<DismissMap>({});
  const [hydrated, setHydrated] = useState(false);
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    const map = loadDismissed();
    setDismissedMap(map);
    saveDismissed(map);
    setHydrated(true);
  }, []);

  useEffect(() => {
    let isMounted = true;
    const run = async () => {
      try {
        const res = await fetch("/api/public/announcements", { cache: "no-store" });
        if (res.ok) {
          const json = await res.json();
          if (!isMounted) return;
          setItems(Array.isArray(json?.announcements) ? json.announcements : []);
        }

        const inAppRes = await fetch("/api/public/in-app-notifications", { cache: "no-store", credentials: "include" });
        if (inAppRes.ok) {
          const inAppJson = await inAppRes.json();
          if (!isMounted) return;
          setInAppItems(Array.isArray(inAppJson?.items) ? inAppJson.items : []);
        }
      } catch {
        // No-op.
      }
    };
    run();
    const timer = setInterval(run, 60000);
    return () => {
      isMounted = false;
      clearInterval(timer);
    };
  }, []);

  const firstActive = useMemo(
    () => items.find((item) => !dismissedMap[`announce-${item.id}`]),
    [items, dismissedMap]
  );
  const firstInApp = useMemo(
    () =>
      inAppItems.find((item) => {
        const key = `inapp-${item.id}`;
        return !dismissedMap[key];
      }),
    [inAppItems, dismissedMap]
  );

  const dismissWithExpiry = (key: string, expiresAt: number) => {
    setDismissedMap((prev) => {
      const next = { ...prev, [key]: expiresAt };
      saveDismissed(next);
      return next;
    });
  };

  const dismissInApp = (id: string) => {
    const key = `inapp-${id}`;
    const expiresAt = Date.now() + IN_APP_DISMISS_DAYS * 24 * 60 * 60 * 1000;
    dismissWithExpiry(key, expiresAt);
  };

  useEffect(() => {
    if (!hydrated || !firstInApp) return;
    setProgress(100);
    const start = setTimeout(() => setProgress(0), 30);
    const timer = setTimeout(() => dismissInApp(firstInApp.id), IN_APP_AUTO_HIDE_MS);
    return () => {
      clearTimeout(start);
      clearTimeout(timer);
    };
  }, [firstInApp?.id]);

  if (!hydrated || (!firstActive && !firstInApp)) return null;

  if (!firstActive && firstInApp) {
    const createdText = new Date(firstInApp.createdAt).toLocaleString();
    return (
      <div
        className="fixed bottom-4 right-4 z-[60] w-[min(420px,calc(100%-2rem))] overflow-hidden rounded-2xl border border-violet-200 bg-white/95 text-slate-900 shadow-2xl backdrop-blur"
        role="status"
        aria-live="polite"
      >
        <div className="h-1 w-full bg-slate-100">
          <div
            className="h-full bg-[linear-gradient(to_right,#432371,#faae7b)]"
            style={{
              width: `${progress}%`,
              transition: `width ${IN_APP_AUTO_HIDE_MS}ms linear`,
            }}
          />
        </div>
        <div className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <div className="mt-0.5 rounded-lg bg-violet-100 p-2 text-violet-700">
                <BellRing className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{firstInApp.subject}</p>
                <p className="mt-1 text-xs leading-5 text-slate-600">{firstInApp.body}</p>
                <p className="mt-2 text-[10px] font-medium uppercase tracking-wide text-slate-400">
                  Broadcast - {createdText}
                </p>
              </div>
            </div>
            <button
              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
              onClick={() => dismissInApp(firstInApp.id)}
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeAnnouncement = firstActive as Announcement;
  const dismissAnnouncement = () => {
    const key = `announce-${activeAnnouncement.id}`;
    const parsedEndsAt = activeAnnouncement.endsAt ? Date.parse(activeAnnouncement.endsAt) : NaN;
    const expiresAt =
      Number.isFinite(parsedEndsAt) && parsedEndsAt > Date.now()
        ? parsedEndsAt
        : Date.now() + ANNOUNCEMENT_DISMISS_DAYS * 24 * 60 * 60 * 1000;
    dismissWithExpiry(key, expiresAt);
  };

  return (
    <div
      className={`fixed left-1/2 top-[70px] z-[60] w-[min(960px,calc(100%-1rem))] -translate-x-1/2 rounded-xl border px-4 py-2 shadow-lg ${typeClasses[activeAnnouncement.type]}`}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="text-sm">
          <p className="font-semibold">{activeAnnouncement.title}</p>
          <p className="text-xs opacity-90">{activeAnnouncement.body}</p>
        </div>
        <button
          className="rounded-md p-1 hover:bg-black/5"
          onClick={dismissAnnouncement}
          aria-label="Dismiss announcement"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
