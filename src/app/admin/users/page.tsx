"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { adminJsonHeaders } from "@/lib/admin/client";

type UserRow = {
  id: string;
  email: string;
  name: string | null;
  plan: "FREE" | "PRO";
  status: "ACTIVE" | "SUSPENDED" | "BANNED";
  adminRole: string;
  country: string | null;
  dailyUses: number;
  createdAt: string;
};

export default function AdminUsersPage() {
  const [q, setQ] = useState("");
  const [plan, setPlan] = useState("");
  const [status, setStatus] = useState("");
  const [items, setItems] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    setLoading(true);
    const query = new URLSearchParams({
      q,
      ...(plan ? { plan } : {}),
      ...(status ? { status } : {}),
    });
    const res = await fetch(`/api/admin/users?${query.toString()}`, { cache: "no-store", credentials: "include" });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json?.error || "Failed to load users");
      setLoading(false);
      return;
    }
    setItems(json.items || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runAction = async (userId: string, action: string) => {
    const res = await fetch(`/api/admin/users/${userId}/actions`, {
      method: "POST",
      headers: adminJsonHeaders(),
      credentials: "include",
      body: JSON.stringify({ action }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json?.error || "Action failed");
      return;
    }
    toast.success(`Action "${action}" executed`);
    fetchUsers();
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search users..."
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <select
            value={plan}
            onChange={(e) => setPlan(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="">All plans</option>
            <option value="FREE">Free</option>
            <option value="PRO">Pro</option>
          </select>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="">All status</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="BANNED">Banned</option>
          </select>
          <button
            onClick={fetchUsers}
            className="rounded-xl bg-[linear-gradient(to_right,#432371,#faae7b)] px-4 py-2 text-sm font-semibold text-white"
          >
            Apply Filters
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white/90 dark:border-slate-800 dark:bg-slate-900/80">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/50">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Plan</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Usage</th>
              <th className="px-4 py-3">Country</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                  Loading users...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                  No users found.
                </td>
              </tr>
            ) : (
              items.map((user) => (
                <tr key={user.id} className="border-b border-slate-100 dark:border-slate-800">
                  <td className="px-4 py-3">
                    <p className="font-medium">{user.name || "Unnamed User"}</p>
                    <p className="text-xs text-slate-500">{user.email}</p>
                  </td>
                  <td className="px-4 py-3">{user.plan}</td>
                  <td className="px-4 py-3">{user.status}</td>
                  <td className="px-4 py-3">{user.dailyUses}</td>
                  <td className="px-4 py-3">{user.country || "-"}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => runAction(user.id, user.plan === "FREE" ? "upgrade_plan" : "downgrade_plan")}
                        className="rounded-lg border border-slate-300 px-2 py-1 text-xs dark:border-slate-700"
                      >
                        {user.plan === "FREE" ? "Upgrade" : "Downgrade"}
                      </button>
                      {user.status === "ACTIVE" ? (
                        <button
                          onClick={() => runAction(user.id, "suspend")}
                          className="rounded-lg border border-amber-300 px-2 py-1 text-xs text-amber-700 dark:border-amber-900 dark:text-amber-200"
                        >
                          Suspend
                        </button>
                      ) : (
                        <button
                          onClick={() => runAction(user.id, "activate")}
                          className="rounded-lg border border-emerald-300 px-2 py-1 text-xs text-emerald-700 dark:border-emerald-900 dark:text-emerald-200"
                        >
                          Activate
                        </button>
                      )}
                      <button
                        onClick={() => runAction(user.id, "force_logout_all")}
                        className="rounded-lg border border-slate-300 px-2 py-1 text-xs dark:border-slate-700"
                      >
                        Force Logout
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
