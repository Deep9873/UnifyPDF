"use client";

import { useEffect, useState } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell } from "recharts";

type FilesData = {
  storageUsedBytes: number;
  totalFiles: number;
  failedFiles: number;
  averageProcessingMsByTool: { tool: string; avgMs: number }[];
  toolUsage: { tool: string; count: number }[];
  fileSizeDistribution: { bucket: string; count: number }[];
  abnormalUsage: { user_id: string; total_requests: number }[];
};

const colors = ["#432371", "#faae7b", "#22c55e", "#06b6d4", "#f97316"];

export default function AdminFilesPage() {
  const [data, setData] = useState<FilesData | null>(null);

  useEffect(() => {
    fetch("/api/admin/files/overview", { credentials: "include" })
      .then((r) => r.json())
      .then(setData);
  }, []);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80">
          <p className="text-xs text-slate-500">Storage Used</p>
          <p className="text-xl font-bold">{(((data?.storageUsedBytes || 0) / 1024 / 1024) || 0).toFixed(1)} MB</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80">
          <p className="text-xs text-slate-500">Total Files</p>
          <p className="text-xl font-bold">{data?.totalFiles || 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80">
          <p className="text-xs text-slate-500">Failed Processing</p>
          <p className="text-xl font-bold">{data?.failedFiles || 0}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="h-[320px] rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80">
          <p className="mb-2 text-sm font-semibold">Tool Usage</p>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data?.toolUsage || []}>
              <XAxis dataKey="tool" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#432371" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="h-[320px] rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80">
          <p className="mb-2 text-sm font-semibold">File Size Distribution</p>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data?.fileSizeDistribution || []} dataKey="count" nameKey="bucket" outerRadius={100}>
                {(data?.fileSizeDistribution || []).map((_, i) => (
                  <Cell key={i} fill={colors[i % colors.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80">
        <p className="mb-2 text-sm font-semibold">Abnormal Usage Alerts</p>
        {(data?.abnormalUsage || []).length === 0 ? (
          <p className="text-sm text-slate-500">No abnormal activity detected.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {data?.abnormalUsage?.map((row) => (
              <li key={row.user_id} className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-amber-800">
                {row.user_id} has {row.total_requests} requests in last hour
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
