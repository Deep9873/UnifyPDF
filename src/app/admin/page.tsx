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
    const timer = setInterval(fetchData, 30000);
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
    </div>
  );
}
