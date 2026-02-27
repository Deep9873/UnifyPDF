"use client";

import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";

type AnalyticsResponse = {
  retention: { week: string; rate: number }[];
  trafficSource: { source: string; count: number }[];
  deviceAnalytics: { device: string; count: number }[];
  countryHeatmap: { country: string; count: number }[];
  toolPopularity: { tool: string; count: number }[];
  churnRate: number;
  revenuePerUserCents: number;
  cohorts: { cohort: string; activeUsers: number }[];
  conversionFunnel: { signups: number; activeToolUsers: number; proUpgrades: number };
};

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<AnalyticsResponse | null>(null);

  useEffect(() => {
    fetch("/api/admin/analytics/overview", { credentials: "include" })
      .then((r) => r.json())
      .then(setData);
  }, []);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80">
          <p className="text-xs text-slate-500">Churn Rate</p>
          <p className="text-2xl font-bold">{data?.churnRate?.toFixed(2) || "0.00"}%</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80">
          <p className="text-xs text-slate-500">Revenue / User</p>
          <p className="text-2xl font-bold">${((data?.revenuePerUserCents || 0) / 100).toFixed(2)}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80">
          <p className="text-xs text-slate-500">Conversion Funnel</p>
          <p className="text-sm">
            {data?.conversionFunnel?.signups || 0} → {data?.conversionFunnel?.activeToolUsers || 0} →{" "}
            {data?.conversionFunnel?.proUpgrades || 0}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="h-[320px] rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80">
          <p className="mb-2 text-sm font-semibold">Retention</p>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data?.retention || []}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="week" />
              <YAxis />
              <Tooltip />
              <Line dataKey="rate" stroke="#432371" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="h-[320px] rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80">
          <p className="mb-2 text-sm font-semibold">Tool Popularity</p>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data?.toolPopularity || []}>
              <XAxis dataKey="tool" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#faae7b" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
