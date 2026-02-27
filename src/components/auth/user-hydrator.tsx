"use client";

import { useEffect } from "react";
import { useUserStore } from "@/lib/store";

export function UserHydrator() {
  const setUser = useUserStore((s) => s.setUser);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store", credentials: "include" });
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        if (data?.user) {
          setUser(data.user);
        }
      } catch {
        // Network/edge errors should not force client-side logout state.
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [setUser]);

  return null;
}
