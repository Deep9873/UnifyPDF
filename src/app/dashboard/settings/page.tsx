"use client";

import { FormEvent, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Footer } from "@/components/layout/footer";

type SettingsUser = {
  id: string;
  email: string;
  name: string | null;
  plan: "FREE" | "PRO";
  dailyUses: number;
};

export default function DashboardSettingsPage() {
  const [user, setUser] = useState<SettingsUser | null>(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/dashboard/settings", { cache: "no-store", credentials: "include" })
      .then((r) => r.json())
      .then((json) => {
        setUser(json.user || null);
        setName(json.user?.name || "");
      });
  }, []);

  const onSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/dashboard/settings", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error || "Failed to update settings");
        return;
      }
      setUser(json.user || null);
      toast.success("Profile updated");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl rounded-2xl border border-gray-200 bg-white p-6">
          <h1 className="text-xl font-bold text-gray-900">Account Settings</h1>
          <p className="mt-1 text-sm text-gray-500">Manage your profile information.</p>

          <form className="mt-6 space-y-4" onSubmit={onSave}>
            <label className="block text-sm text-gray-700">
              Full Name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm"
              />
            </label>

            <label className="block text-sm text-gray-700">
              Email
              <input
                value={user?.email || ""}
                disabled
                className="mt-1 w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-500"
              />
            </label>

            <label className="block text-sm text-gray-700">
              Plan
              <input
                value={user?.plan || "FREE"}
                disabled
                className="mt-1 w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-500"
              />
            </label>

            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[linear-gradient(to_right,#432371,#faae7b)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </form>
        </div>
      </main>
      <Footer />
    </>
  );
}
