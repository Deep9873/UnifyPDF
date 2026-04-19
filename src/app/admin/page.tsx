"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Database,
  DollarSign,
  FileStack,
  UserPlus,
  Users,
  Zap,
} from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Cell,
  BarChart,
  Bar,
} from "recharts";
import { MetricCard, MetricSkeleton } from "@/components/admin/metric-card";
import { ChartCard } from "@/components/admin/chart-card";

type OverviewResponse = {
  stats: {
    totalUsers: number;
    activeUsers: number;
    newUsersToday: number;
    totalFilesProcessed: number;
    filesProcessedToday: number;
    revenueTodayCents: number;
    revenueMonthCents: number;
    proSubscribers: number;
    conversionRate: number;
    apiUsageToday: number;
    failedProcessingCount: number;
    errorRate: number;
    storageUsedBytes: number;
  };
  charts: {
    monthlyUserGrowth: { month: string; users: number }[];
    dailyRevenue: { day: string; revenueCents: number }[];
    toolDistribution: { tool: string; count: number }[];
  };
  providerUsage: {
    monthStart: string;
    keys: Array<{
      provider: string;
      keyLabel: string;
      totalCallsMonth: number;
      successfulCallsMonth: number;
      failedCallsMonth: number;
      callsToday: number;
      monthlyLimit: number | null;
      remainingThisMonth: number | null;
      lastUsedAt: string | null;
      runtimeVisible: boolean;
      inProgressCalls: number;
    }>;
    diagnostics: {
      cloudmersiveEnabled: boolean;
      adobeEnabled: boolean;
      cloudmersiveKeysVisible: string[];
      adobeKeysVisible: string[];
      latestExternalApiUsageAt: string | null;
    };
    recentEvents: Array<{
      provider: string;
      keyLabel: string;
      operation: string;
      state: "started" | "success" | "failed";
      errorCode: string | null;
      createdAt: string;
    }>;
  };
};

const pieColors = ["#432371", "#faae7b", "#8b5cf6", "#06b6d4", "#10b981", "#f43f5e", "#64748b"];

function formatCurrency(cents: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export default function AdminDashboardPage() {
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<OverviewResponse | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/dashboard/overview?days=${days}`, { cache: "no-store", credentials: "include" });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || "Failed to load dashboard.");
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const timer = setInterval(fetchData, 10000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days]);

  const revenueGraph = useMemo(
    () =>
      (data?.charts.dailyRevenue || []).map((d) => ({
        ...d,
        revenue: Number((d.revenueCents / 100).toFixed(2)),
      })),
    [data]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Platform Health Overview</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time operational insight for growth, revenue, and reliability.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
          <button
            onClick={fetchData}
            className="rounded-xl bg-[linear-gradient(to_right,#432371,#faae7b)] px-4 py-2 text-sm font-semibold text-white"
          >
            Refresh
          </button>
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/20 dark:text-red-200">
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading || !data ? (
          Array.from({ length: 8 }).map((_, i) => <MetricSkeleton key={i} />)
        ) : (
          <>
            <MetricCard label="Total Users" value={data.stats.totalUsers.toLocaleString()} icon={Users} />
            <MetricCard label="Active Users" value={data.stats.activeUsers.toLocaleString()} icon={Activity} />
            <MetricCard label="New Users Today" value={String(data.stats.newUsersToday)} icon={UserPlus} />
            <MetricCard label="Files Today" value={String(data.stats.filesProcessedToday)} icon={FileStack} />
            <MetricCard label="Revenue Today" value={formatCurrency(data.stats.revenueTodayCents)} icon={DollarSign} />
            <MetricCard label="Revenue Month" value={formatCurrency(data.stats.revenueMonthCents)} icon={Zap} />
            <MetricCard label="Error Rate" value={`${data.stats.errorRate}%`} icon={AlertTriangle} />
            <MetricCard label="Storage Used" value={formatBytes(data.stats.storageUsedBytes)} icon={Database} />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartCard title="Monthly User Growth">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data?.charts.monthlyUserGrowth || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#64748b33" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="users" stroke="#432371" strokeWidth={3} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Tool Usage Share">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data?.charts.toolDistribution || []} dataKey="count" nameKey="tool" outerRadius={110}>
                {(data?.charts.toolDistribution || []).map((_, i) => (
                  <Cell key={i} fill={pieColors[i % pieColors.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard title="Revenue Trend">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={revenueGraph}>
            <CartesianGrid strokeDasharray="3 3" stroke="#64748b33" />
            <XAxis dataKey="day" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="revenue" fill="#faae7b" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">External API Key Usage</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Exact per-key usage so we can see remaining monthly headroom before limits hit.
          </p>
        </div>

        {loading || !data ? (
          <div className="text-sm text-slate-500">Loading API usage...</div>
        ) : data.providerUsage.keys.length === 0 ? (
          <div className="text-sm text-slate-500">No external API usage recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-3 py-2">Provider</th>
                  <th className="px-3 py-2">Key</th>
                  <th className="px-3 py-2">Today</th>
                  <th className="px-3 py-2">Month</th>
                  <th className="px-3 py-2">Success</th>
                  <th className="px-3 py-2">Failed</th>
                  <th className="px-3 py-2">Live</th>
                  <th className="px-3 py-2">Limit</th>
                  <th className="px-3 py-2">Remaining</th>
                  <th className="px-3 py-2">Last Used</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-900">
                {data.providerUsage.keys.map((item) => {
                  const resolvedLimit = item.monthlyLimit;
                  const resolvedRemaining =
                    item.remainingThisMonth ??
                    (resolvedLimit === null ? null : Math.max(0, resolvedLimit - item.totalCallsMonth));

                  return (
                    <tr key={`${item.provider}:${item.keyLabel}`} className="text-slate-700 dark:text-slate-200">
                      <td className="px-3 py-3 font-medium capitalize">{item.provider}</td>
                      <td className="px-3 py-3 font-mono text-xs">{item.keyLabel}</td>
                      <td className="px-3 py-3">{item.callsToday}</td>
                      <td className="px-3 py-3">{item.totalCallsMonth}</td>
                      <td className="px-3 py-3 text-emerald-600 dark:text-emerald-400">{item.successfulCallsMonth}</td>
                      <td className="px-3 py-3 text-rose-600 dark:text-rose-400">{item.failedCallsMonth}</td>
                      <td className="px-3 py-3 font-semibold text-amber-600 dark:text-amber-400">{item.inProgressCalls}</td>
                      <td className="px-3 py-3">{resolvedLimit ?? "-"}</td>
                      <td className="px-3 py-3 font-semibold">{resolvedRemaining ?? "-"}</td>
                      <td className="px-3 py-3 text-xs text-slate-500">
                        {item.lastUsedAt ? new Date(item.lastUsedAt).toLocaleString() : "Not used yet"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!loading && data ? (
          <div className="mt-5 space-y-4">
            <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-300 lg:grid-cols-3">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">Runtime visibility</p>
              <p className="mt-2">Cloudmersive: {data.providerUsage.diagnostics.cloudmersiveEnabled ? "enabled" : "disabled"}</p>
              <p>Adobe: {data.providerUsage.diagnostics.adobeEnabled ? "enabled" : "disabled"}</p>
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">Keys seen by runtime</p>
              <p className="mt-2">Cloudmersive: {data.providerUsage.diagnostics.cloudmersiveKeysVisible.join(", ") || "none"}</p>
              <p>Adobe: {data.providerUsage.diagnostics.adobeKeysVisible.join(", ") || "none"}</p>
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">Latest provider event</p>
              <p className="mt-2">
                {data.providerUsage.diagnostics.latestExternalApiUsageAt
                  ? new Date(data.providerUsage.diagnostics.latestExternalApiUsageAt).toLocaleString()
                  : "No provider calls recorded yet"}
              </p>
            </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/50">
              <div className="mb-3">
                <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">Recent provider events</p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Live request activity across configured external APIs.</p>
              </div>
              {data.providerUsage.recentEvents.length === 0 ? (
                <p className="text-sm text-slate-500">No provider events recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {data.providerUsage.recentEvents.map((event, index) => (
                    <div
                      key={`${event.provider}:${event.keyLabel}:${event.createdAt}:${index}`}
                      className="flex flex-col gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 md:flex-row md:items-center md:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold capitalize text-slate-900 dark:text-slate-100">
                          {event.provider} · {event.operation}
                        </p>
                        <p className="font-mono text-[11px] text-slate-500">{event.keyLabel}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 font-semibold uppercase tracking-wide ${
                            event.state === "success"
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                              : event.state === "failed"
                              ? "bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                              : "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
                          }`}
                        >
                          {event.state}
                        </span>
                        <span>{new Date(event.createdAt).toLocaleTimeString()}</span>
                        {event.errorCode && event.errorCode !== "started" ? (
                          <span className="font-mono text-[11px] text-slate-500">{event.errorCode}</span>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

