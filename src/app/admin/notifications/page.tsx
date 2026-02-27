"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { adminJsonHeaders } from "@/lib/admin/client";

type Campaign = {
  id: string;
  segment: string;
  subject: string;
  channel: string;
  createdAt: string;
  _count: { deliveryLogs: number };
};

export default function AdminNotificationsPage() {
  const [segment, setSegment] = useState("all");
  const [channel, setChannel] = useState("EMAIL");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);

  const fetchLogs = async () => {
    const res = await fetch("/api/admin/notifications/logs", { cache: "no-store", credentials: "include" });
    const json = await res.json();
    if (!res.ok) return toast.error(json?.error || "Failed to load logs");
    setCampaigns(json.campaigns || []);
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const sendBroadcast = async () => {
    const res = await fetch("/api/admin/notifications/broadcast", {
      method: "POST",
      headers: adminJsonHeaders(),
      credentials: "include",
      body: JSON.stringify({ segment, channel, subject, message }),
    });
    const json = await res.json();
    if (!res.ok) return toast.error(json?.error || "Failed to queue broadcast");
    toast.success(`Queued for ${json.queuedRecipients} recipients`);
    setSubject("");
    setMessage("");
    fetchLogs();
  };

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80">
        <h3 className="text-sm font-semibold">Broadcast Center</h3>
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
          <select
            value={segment}
            onChange={(e) => setSegment(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="all">All users</option>
            <option value="free">Free users</option>
            <option value="pro">Pro users</option>
          </select>
          <select
            value={channel}
            onChange={(e) => setChannel(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="EMAIL">Email</option>
            <option value="PUSH">Push</option>
            <option value="IN_APP">In-app</option>
          </select>
        </div>
        <input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Subject"
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        />
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Message body"
          className="h-40 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        />
        <button
          onClick={sendBroadcast}
          className="rounded-xl bg-[linear-gradient(to_right,#432371,#faae7b)] px-4 py-2 text-sm font-semibold text-white"
        >
          Send Broadcast
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80">
        <h3 className="mb-3 text-sm font-semibold">Delivery Logs</h3>
        <ul className="space-y-2 text-sm">
          {campaigns.map((c) => (
            <li key={c.id} className="rounded-xl border border-slate-100 px-3 py-2 dark:border-slate-800">
              <p className="font-medium">{c.subject}</p>
              <p className="text-xs text-slate-500">
                {c.segment} • {c.channel} • {c._count.deliveryLogs} recipients
              </p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
