"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, RefreshCw, Trash2 } from "lucide-react";
import { adminJsonHeaders } from "@/lib/admin/client";

type ErrorRow = {
  id: string;
  createdAt: string;
  ipAddress: string | null;
  userAgent: string | null;
  user: {
    id: string;
    email: string;
    name: string | null;
    plan: string;
    adminRole: string;
  } | null;
  metadata: Record<string, unknown> | null;
};

export default function AdminErrorsPage() {
  const [rows, setRows] = useState<ErrorRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deletingAll, setDeletingAll] = useState(false);

  useEffect(() => {
    let mounted = true;

    const load = async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const res = await fetch("/api/admin/errors?take=100", {
          cache: "no-store",
          credentials: "include",
        });
        const json = (await res.json().catch(() => null)) as { errors?: ErrorRow[]; error?: string } | null;
        if (!res.ok) throw new Error(json?.error || "Failed to fetch tool errors.");
        if (!mounted) return;
        setRows(json?.errors || []);
        setError(null);
      } catch (err) {
        if (!mounted) return;
        setError(err instanceof Error ? err.message : "Failed to fetch tool errors.");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    void load();
    const timer = window.setInterval(() => void load(true), 10000);
    return () => {
      mounted = false;
      window.clearInterval(timer);
    };
  }, []);

  const loadRows = async () => {
    const res = await fetch("/api/admin/errors?take=100", {
      cache: "no-store",
      credentials: "include",
    });
    const json = (await res.json().catch(() => null)) as { errors?: ErrorRow[]; error?: string } | null;
    if (!res.ok) throw new Error(json?.error || "Failed to fetch tool errors.");
    setRows(json?.errors || []);
    setError(null);
  };

  const deleteRow = async (id: string) => {
    try {
      setDeletingId(id);
      const res = await fetch(`/api/admin/errors/${id}`, {
        method: "DELETE",
        credentials: "include",
        headers: adminJsonHeaders(),
      });
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(json?.error || "Failed to delete error.");
      setRows((prev) => prev.filter((row) => row.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete error.");
    } finally {
      setDeletingId(null);
    }
  };

  const deleteAll = async () => {
    try {
      setDeletingAll(true);
      const res = await fetch("/api/admin/errors?all=1", {
        method: "DELETE",
        credentials: "include",
        headers: adminJsonHeaders(),
      });
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(json?.error || "Failed to clear errors.");
      setRows([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to clear errors.");
    } finally {
      setDeletingAll(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500">Live failures</p>
            <h2 className="text-xl font-semibold">Tool Error Monitor</h2>
            <p className="mt-1 text-sm text-slate-500">
              Auto-refreshes every 10 seconds with the latest backend conversion and download failures.
            </p>
          </div>
          <button
            onClick={() => void loadRows()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
          <button
            onClick={() => void deleteAll()}
            disabled={rows.length === 0 || deletingAll}
            className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-3 py-2 text-sm font-medium text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
            {deletingAll ? "Deleting..." : "Delete All"}
          </button>
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <div className="space-y-4">
        {loading && rows.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white/90 p-5 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/80">
            Loading recent failures...
          </div>
        ) : rows.length === 0 ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-700">
            No tool failures recorded recently.
          </div>
        ) : (
          rows.map((row) => {
            const meta = row.metadata || {};
            return (
              <div
                key={row.id}
                className="rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="rounded-xl bg-red-100 p-2 text-red-600">
                      <AlertTriangle className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {String(meta.tool || "unknown-tool")}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {new Date(row.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    {String(meta.route || "unknown-route")}
                  </span>
                </div>

                <div className="mt-3 flex justify-end">
                  <button
                    onClick={() => void deleteRow(row.id)}
                    disabled={deletingId === row.id}
                    className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {deletingId === row.id ? "Deleting..." : "Delete"}
                  </button>
                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div className="space-y-2 text-sm">
                    <p><span className="font-semibold">Error:</span> {String(meta.errorMessage || "Unknown error")}</p>
                    <p><span className="font-semibold">File:</span> {String(meta.fileName || "N/A")}</p>
                    <p><span className="font-semibold">Size:</span> {meta.fileSize ? `${meta.fileSize} bytes` : "N/A"}</p>
                    <p><span className="font-semibold">Source URL:</span> {String(meta.sourceUrl || "N/A")}</p>
                  </div>
                  <div className="space-y-2 text-sm">
                    <p><span className="font-semibold">User:</span> {row.user?.email || "Anonymous"}</p>
                    <p><span className="font-semibold">Plan:</span> {row.user?.plan || "FREE"}</p>
                    <p><span className="font-semibold">IP:</span> {row.ipAddress || "N/A"}</p>
                    <p className="break-all"><span className="font-semibold">Agent:</span> {row.userAgent || "N/A"}</p>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
