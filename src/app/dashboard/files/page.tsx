"use client";

import { useEffect, useState } from "react";
import { Footer } from "@/components/layout/footer";

type FileRow = {
  id: string;
  originalName: string;
  toolUsed: string;
  fileSize: number;
  status: string;
  processingMs: number | null;
  createdAt: string;
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function DashboardFilesPage() {
  const [items, setItems] = useState<FileRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/files", { cache: "no-store", credentials: "include" })
      .then((r) => r.json())
      .then((json) => setItems(json.items || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl rounded-2xl border border-gray-200 bg-white p-6">
          <h1 className="text-xl font-bold text-gray-900">My Files</h1>
          <p className="mt-1 text-sm text-gray-500">Recent processed files and tool activity.</p>

          <div className="mt-6 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2">File</th>
                  <th className="px-3 py-2">Tool</th>
                  <th className="px-3 py-2">Size</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Processed</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td className="px-3 py-4 text-gray-500" colSpan={5}>
                      Loading...
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td className="px-3 py-4 text-gray-500" colSpan={5}>
                      No files processed yet.
                    </td>
                  </tr>
                ) : (
                  items.map((row) => (
                    <tr key={row.id} className="border-t border-gray-100">
                      <td className="px-3 py-3 font-medium text-gray-900">{row.originalName}</td>
                      <td className="px-3 py-3 text-gray-600">{row.toolUsed}</td>
                      <td className="px-3 py-3 text-gray-600">{formatBytes(row.fileSize)}</td>
                      <td className="px-3 py-3 text-gray-600">{row.status}</td>
                      <td className="px-3 py-3 text-gray-600">{new Date(row.createdAt).toLocaleString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
