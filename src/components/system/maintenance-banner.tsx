"use client";

import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { usePathname } from "next/navigation";
import { useUserStore } from "@/lib/store";

export function MaintenanceBanner() {
  const pathname = usePathname();
  const user = useUserStore((s) => s.user);
  const [enabled, setEnabled] = useState(false);
  const [message, setMessage] = useState("Scheduled maintenance in progress.");

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      try {
        const res = await fetch("/api/public/system-status", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (!mounted) return;
        setEnabled(Boolean(data?.maintenance?.enabled));
        setMessage(data?.maintenance?.message || "Scheduled maintenance in progress.");
      } catch {
        // Keep maintenance hidden on request failures.
      }
    };
    run();
    const interval = setInterval(run, 30000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  const isAdmin = String(user?.adminRole || "").includes("ADMIN");
  const isAdminPath = pathname.startsWith("/admin");

  if (!enabled || isAdmin || isAdminPath) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-amber-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 text-amber-600" />
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Maintenance Mode</h2>
            <p className="mt-2 text-sm text-gray-700">{message}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

