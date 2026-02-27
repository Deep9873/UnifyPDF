"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { adminJsonHeaders } from "@/lib/admin/client";

type SystemData = {
  systemSettings: {
    id: string;
    key: string;
    value: { enabled?: boolean; message?: string; dailyLimit?: number };
  }[];
  featureFlags: { id: string; key: string; enabled: boolean; rollout: number }[];
  scheduledTasks: { id: string; name: string; cron: string; status: string }[];
};

export default function AdminSystemPage() {
  const [data, setData] = useState<SystemData | null>(null);
  const [maintenanceEnabled, setMaintenanceEnabled] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState("Scheduled maintenance in progress.");
  const [flagKey, setFlagKey] = useState("");
  const [flagEnabled, setFlagEnabled] = useState(false);
  const [flagRollout, setFlagRollout] = useState(100);
  const [anonymousLimitEnabled, setAnonymousLimitEnabled] = useState(true);
  const [anonymousDailyLimit, setAnonymousDailyLimit] = useState(10);

  const fetchData = async () => {
    const res = await fetch("/api/admin/system/settings", { cache: "no-store", credentials: "include" });
    const json = await res.json();
    if (!res.ok) return toast.error(json?.error || "Failed to load system settings");
    setData(json);
    const mode = (json.systemSettings || []).find((x: { key: string }) => x.key === "maintenance_mode");
    if (mode?.value) {
      setMaintenanceEnabled(Boolean(mode.value.enabled));
      setMaintenanceMessage(mode.value.message || "");
    }
    const anonLimit = (json.systemSettings || []).find(
      (x: { key: string }) => x.key === "anonymous_usage_limit"
    );
    if (anonLimit?.value) {
      setAnonymousLimitEnabled(anonLimit.value.enabled !== false);
      setAnonymousDailyLimit(Number(anonLimit.value.dailyLimit || 10));
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const updateMaintenance = async () => {
    const res = await fetch("/api/admin/system/settings", {
      method: "PUT",
      headers: adminJsonHeaders(),
      credentials: "include",
      body: JSON.stringify({
        action: "maintenance_mode",
        enabled: maintenanceEnabled,
        message: maintenanceMessage,
      }),
    });
    const json = await res.json();
    if (!res.ok) return toast.error(json?.error || "Failed to update maintenance mode");
    toast.success("Maintenance mode updated");
    fetchData();
  };

  const saveFeatureFlag = async () => {
    const res = await fetch("/api/admin/system/settings", {
      method: "PUT",
      headers: adminJsonHeaders(),
      credentials: "include",
      body: JSON.stringify({
        action: "feature_flag",
        key: flagKey,
        enabled: flagEnabled,
        rollout: flagRollout,
      }),
    });
    const json = await res.json();
    if (!res.ok) return toast.error(json?.error || "Failed to save feature flag");
    toast.success("Feature flag saved");
    setFlagKey("");
    setFlagEnabled(false);
    setFlagRollout(100);
    fetchData();
  };

  const updateAnonymousUsageLimit = async () => {
    const res = await fetch("/api/admin/system/settings", {
      method: "PUT",
      headers: adminJsonHeaders(),
      credentials: "include",
      body: JSON.stringify({
        action: "anonymous_usage_limit",
        enabled: anonymousLimitEnabled,
        dailyLimit: anonymousDailyLimit,
      }),
    });
    const json = await res.json();
    if (!res.ok) return toast.error(json?.error || "Failed to update anonymous limit");
    toast.success("Anonymous usage limit updated");
    fetchData();
  };

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80">
        <h3 className="text-sm font-semibold">Maintenance Mode</h3>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={maintenanceEnabled}
            onChange={(e) => setMaintenanceEnabled(e.target.checked)}
          />
          Enable maintenance mode
        </label>
        <textarea
          value={maintenanceMessage}
          onChange={(e) => setMaintenanceMessage(e.target.value)}
          className="h-20 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        />
        <button
          onClick={updateMaintenance}
          className="rounded-xl bg-[linear-gradient(to_right,#432371,#faae7b)] px-4 py-2 text-sm font-semibold text-white"
        >
          Save Maintenance Mode
        </button>
      </div>

      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80">
        <h3 className="text-sm font-semibold">Feature Flag</h3>
        <input
          value={flagKey}
          onChange={(e) => setFlagKey(e.target.value)}
          placeholder="flag_key"
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        />
        <div className="grid grid-cols-2 gap-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={flagEnabled} onChange={(e) => setFlagEnabled(e.target.checked)} />
            Enabled
          </label>
          <input
            type="number"
            min={0}
            max={100}
            value={flagRollout}
            onChange={(e) => setFlagRollout(Number(e.target.value))}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
        <button
          onClick={saveFeatureFlag}
          className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold dark:border-slate-700"
        >
          Save Feature Flag
        </button>
      </div>

      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80">
        <h3 className="text-sm font-semibold">Anonymous Daily Limit</h3>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={anonymousLimitEnabled}
            onChange={(e) => setAnonymousLimitEnabled(e.target.checked)}
          />
          Enable anonymous per-device limit
        </label>
        <label className="block text-xs text-slate-500">
          Daily operations per anonymous device
          <input
            type="number"
            min={1}
            max={1000}
            value={anonymousDailyLimit}
            onChange={(e) => setAnonymousDailyLimit(Math.max(1, Number(e.target.value || 1)))}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
        </label>
        <button
          onClick={updateAnonymousUsageLimit}
          className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold dark:border-slate-700"
        >
          Save Anonymous Limit
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80 xl:col-span-2">
        <h3 className="mb-3 text-sm font-semibold">Scheduled Tasks</h3>
        <ul className="space-y-2 text-sm">
          {(data?.scheduledTasks || []).map((task) => (
            <li key={task.id} className="rounded-xl border border-slate-100 px-3 py-2 dark:border-slate-800">
              <p className="font-medium">{task.name}</p>
              <p className="text-xs text-slate-500">
                {task.cron} • {task.status}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
