"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { adminJsonHeaders } from "@/lib/admin/client";

type ToolSetting = {
  toolKey: string;
  enabled: boolean;
  isBeta: boolean;
  maxFileSizeMb: number;
  freeDailyLimit: number;
  compressionPreset: string | null;
  watermarkDefault: string | null;
  seoDescription: string | null;
  queuePriority: number;
};

export default function AdminToolsPage() {
  const [settings, setSettings] = useState<ToolSetting[]>([]);

  const fetchSettings = async () => {
    const res = await fetch("/api/admin/tools/settings", { cache: "no-store", credentials: "include" });
    const json = await res.json();
    if (!res.ok) return toast.error(json?.error || "Failed to load settings");
    setSettings(json.toolSettings || []);
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const updateSetting = (toolKey: string, patch: Partial<ToolSetting>) => {
    setSettings((prev) => prev.map((s) => (s.toolKey === toolKey ? { ...s, ...patch } : s)));
  };

  const saveAll = async () => {
    const res = await fetch("/api/admin/tools/settings", {
      method: "PUT",
      headers: adminJsonHeaders(),
      credentials: "include",
      body: JSON.stringify({ tools: settings }),
    });
    const json = await res.json();
    if (!res.ok) return toast.error(json?.error || "Save failed");
    if (typeof window !== "undefined") {
      window.localStorage.setItem("unifypdf-tool-catalog-updated", String(Date.now()));
      window.dispatchEvent(new Event("unifypdf:tool-catalog-refresh"));
    }
    toast.success("Tool settings updated");
  };

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white/90 dark:border-slate-800 dark:bg-slate-900/80">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 dark:bg-slate-950/50">
            <tr>
              <th className="px-4 py-3">Tool</th>
              <th className="px-4 py-3">Enabled</th>
              <th className="px-4 py-3">Beta</th>
              <th className="px-4 py-3">Max Size MB</th>
              <th className="px-4 py-3">Free Daily Limit</th>
              <th className="px-4 py-3">Queue Priority</th>
            </tr>
          </thead>
          <tbody>
            {settings.map((tool) => (
              <tr key={tool.toolKey} className="border-b border-slate-100 dark:border-slate-800">
                <td className="px-4 py-3 font-medium">{tool.toolKey}</td>
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={tool.enabled}
                    onChange={(e) => updateSetting(tool.toolKey, { enabled: e.target.checked })}
                  />
                </td>
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={tool.isBeta}
                    onChange={(e) => updateSetting(tool.toolKey, { isBeta: e.target.checked })}
                  />
                </td>
                <td className="px-4 py-3">
                  <input
                    type="number"
                    value={tool.maxFileSizeMb}
                    onChange={(e) => updateSetting(tool.toolKey, { maxFileSizeMb: Number(e.target.value) })}
                    className="w-24 rounded-lg border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-950"
                  />
                </td>
                <td className="px-4 py-3">
                  <input
                    type="number"
                    value={tool.freeDailyLimit}
                    onChange={(e) => updateSetting(tool.toolKey, { freeDailyLimit: Number(e.target.value) })}
                    className="w-24 rounded-lg border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-950"
                  />
                </td>
                <td className="px-4 py-3">
                  <input
                    type="number"
                    value={tool.queuePriority}
                    onChange={(e) => updateSetting(tool.toolKey, { queuePriority: Number(e.target.value) })}
                    className="w-24 rounded-lg border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-950"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button
        onClick={saveAll}
        className="rounded-xl bg-[linear-gradient(to_right,#432371,#faae7b)] px-4 py-2 text-sm font-semibold text-white"
      >
        Save Tool Settings
      </button>
    </div>
  );
}
