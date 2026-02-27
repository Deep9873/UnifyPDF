"use client";

import { useEffect, useMemo, useState } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from "recharts";
import { Footer } from "@/components/layout/footer";

type UsageResponse = {
  byTool: { tool: string; count: number; totalBytes: number }[];
  byDay: { day: string; count: number }[];
};

export default function DashboardUsagePage() {
  const [data, setData] = useState<UsageResponse>({ byTool: [], byDay: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/usage?days=30", { cache: "no-store", credentials: "include" })
      .then((r) => r.json())
      .then((json) => setData({ byTool: json.byTool || [], byDay: json.byDay || [] }))
      .finally(() => setLoading(false));
  }, []);

  const chartData = useMemo(() => data.byTool.slice(0, 8), [data.byTool]);

  return (
    <>
      <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 xl:grid-cols-2">
          <section className="h-[340px] rounded-2xl border border-gray-200 bg-white p-4">
            <h2 className="mb-3 text-sm font-semibold text-gray-900">Usage by Tool (30 days)</h2>
            {loading ? (
              <p className="text-sm text-gray-500">Loading...</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="tool" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#432371" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </section>

          <section className="h-[340px] rounded-2xl border border-gray-200 bg-white p-4">
            <h2 className="mb-3 text-sm font-semibold text-gray-900">Daily Activity</h2>
            {loading ? (
              <p className="text-sm text-gray-500">Loading...</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.byDay}>
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#faae7b" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
