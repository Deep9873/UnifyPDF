"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { adminJsonHeaders } from "@/lib/admin/client";

type SecurityData = {
  failedLoginsToday: number;
  adminSessions: number;
  suspiciousAlerts: { ipAddress: string; count: number }[];
  blacklistedIps: { id: string; ipAddress: string; reason: string | null }[];
};

export default function AdminSecurityPage() {
  const [data, setData] = useState<SecurityData | null>(null);
  const [ipAddress, setIpAddress] = useState("");
  const [reason, setReason] = useState("");

  const fetchData = async () => {
    const res = await fetch("/api/admin/security/overview", { cache: "no-store", credentials: "include" });
    const json = await res.json();
    if (!res.ok) return toast.error(json?.error || "Failed to load security data");
    setData(json);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const blacklist = async () => {
    const res = await fetch("/api/admin/security/overview", {
      method: "POST",
      headers: adminJsonHeaders(),
      credentials: "include",
      body: JSON.stringify({ action: "blacklist", ipAddress, reason }),
    });
    const json = await res.json();
    if (!res.ok) return toast.error(json?.error || "Failed to blacklist IP");
    toast.success("IP blacklisted");
    setIpAddress("");
    setReason("");
    fetchData();
  };

  const unblacklist = async (ip: string) => {
    const res = await fetch("/api/admin/security/overview", {
      method: "POST",
      headers: adminJsonHeaders(),
      credentials: "include",
      body: JSON.stringify({ action: "unblacklist", ipAddress: ip }),
    });
    const json = await res.json();
    if (!res.ok) return toast.error(json?.error || "Failed to remove IP");
    toast.success("IP removed");
    fetchData();
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80">
          <p className="text-xs text-slate-500">Failed Logins Today</p>
          <p className="text-2xl font-bold">{data?.failedLoginsToday || 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80">
          <p className="text-xs text-slate-500">Active Admin Sessions</p>
          <p className="text-2xl font-bold">{data?.adminSessions || 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80">
          <p className="text-xs text-slate-500">Suspicious Alerts</p>
          <p className="text-2xl font-bold">{data?.suspiciousAlerts?.length || 0}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80">
        <h3 className="mb-3 text-sm font-semibold">Blacklist IP</h3>
        <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
          <input
            value={ipAddress}
            onChange={(e) => setIpAddress(e.target.value)}
            placeholder="IP address"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <button
            onClick={blacklist}
            className="rounded-xl bg-[linear-gradient(to_right,#432371,#faae7b)] px-4 py-2 text-sm font-semibold text-white"
          >
            Add to Blacklist
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80">
        <h3 className="mb-3 text-sm font-semibold">Blacklisted IPs</h3>
        <ul className="space-y-2">
          {(data?.blacklistedIps || []).map((ip) => (
            <li
              key={ip.id}
              className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 text-sm dark:border-slate-800"
            >
              <div>
                <p className="font-medium">{ip.ipAddress}</p>
                <p className="text-xs text-slate-500">{ip.reason || "No reason provided"}</p>
              </div>
              <button
                onClick={() => unblacklist(ip.ipAddress)}
                className="rounded-lg border border-slate-300 px-2 py-1 text-xs dark:border-slate-700"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
