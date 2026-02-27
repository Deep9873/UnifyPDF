"use client";

import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { adminJsonHeaders } from "@/lib/admin/client";

type TicketListItem = {
  id: string;
  subject: string;
  status: "CREATED" | "IN_PROGRESS" | "RESOLVED";
  createdAt: string;
  updatedAt: string;
  deleteAfter: string | null;
  unreadCount: number;
  user: {
    id: string;
    email: string;
    name: string | null;
    plan: "FREE" | "PRO";
  };
  lastMessage: {
    body: string;
    senderType: "USER" | "ADMIN";
    createdAt: string;
  } | null;
};

type TicketDetail = {
  id: string;
  subject: string;
  status: "CREATED" | "IN_PROGRESS" | "RESOLVED";
  createdAt: string;
  updatedAt: string;
  deleteAfter: string | null;
  user: {
    id: string;
    email: string;
    name: string | null;
    plan: "FREE" | "PRO";
    lastLoginAt: string | null;
    createdAt: string;
  };
  messages: Array<{
    id: string;
    senderType: "USER" | "ADMIN";
    body: string;
    readByUserAt: string | null;
    readByAdminAt: string | null;
    createdAt: string;
    attachments: Array<{
      id: string;
      originalName: string;
      mimeType: string;
      sizeBytes: number;
      createdAt: string;
    }>;
  }>;
};

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function AdminTicketsPage() {
  const [statusFilter, setStatusFilter] = useState("open");
  const [tickets, setTickets] = useState<TicketListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<TicketDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [reply, setReply] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchTickets = async (preserveSelected = true) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/tickets?status=${encodeURIComponent(statusFilter)}`, {
        cache: "no-store",
        credentials: "include",
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(json?.error || "Failed to load tickets");
        setTickets([]);
        return;
      }
      const next = (json?.tickets || []) as TicketListItem[];
      setTickets(next);
      if (!preserveSelected || !selectedId || !next.some((t) => t.id === selectedId)) {
        setSelectedId(next[0]?.id || null);
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchDetail = async (id: string) => {
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/admin/tickets/${id}`, {
        cache: "no-store",
        credentials: "include",
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(json?.error || "Failed to load ticket");
        setDetail(null);
        return;
      }
      setDetail(json.ticket as TicketDetail);
      await fetch(`/api/admin/tickets/${id}/read`, {
        method: "POST",
        credentials: "include",
        headers: adminJsonHeaders(),
      }).catch(() => undefined);
      fetchTickets(true);
    } finally {
      setDetailLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    fetchDetail(selectedId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const summary = useMemo(() => {
    const unread = tickets.reduce((sum, ticket) => sum + (ticket.unreadCount || 0), 0);
    return { total: tickets.length, unread };
  }, [tickets]);

  const sendReply = async () => {
    if (!selectedId) return;
    const text = reply.trim();
    if (text.length < 2) {
      toast.error("Reply must be at least 2 characters.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/tickets/${selectedId}/reply`, {
        method: "POST",
        credentials: "include",
        headers: adminJsonHeaders(),
        body: JSON.stringify({ message: text }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(json?.error || "Failed to send reply");
        return;
      }
      setReply("");
      await fetchDetail(selectedId);
      await fetchTickets(true);
      toast.success("Reply sent");
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (status: "CREATED" | "IN_PROGRESS" | "RESOLVED") => {
    if (!selectedId) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/tickets/${selectedId}/status`, {
        method: "PUT",
        credentials: "include",
        headers: adminJsonHeaders(),
        body: JSON.stringify({ status }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(json?.error || "Failed to update status");
        return;
      }

      if (status === "RESOLVED") {
        toast.success("Ticket marked resolved. It will be auto-deleted after 2 days.");
        await fetchDetail(selectedId);
        await fetchTickets(true);
        return;
      }

      toast.success("Ticket status updated");
      await fetchDetail(selectedId);
      await fetchTickets(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
      <section className="rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80 xl:col-span-1">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">Support Tickets</h3>
          <span className="rounded-full bg-slate-100 px-2 py-1 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {summary.unread} unread
          </span>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="mb-3 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        >
          <option value="open">Open (Created + In Progress)</option>
          <option value="CREATED">Created</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="RESOLVED">Resolved</option>
          <option value="ALL">All</option>
        </select>

        <div className="space-y-2">
          {loading ? (
            <p className="text-sm text-slate-500">Loading...</p>
          ) : tickets.length === 0 ? (
            <p className="text-sm text-slate-500">No tickets found.</p>
          ) : (
            tickets.map((ticket) => (
              <button
                key={ticket.id}
                onClick={() => setSelectedId(ticket.id)}
                className={`w-full rounded-xl border px-3 py-2 text-left transition ${
                  selectedId === ticket.id
                    ? "border-violet-300 bg-violet-50 dark:border-violet-700 dark:bg-violet-950/40"
                    : "border-slate-100 bg-white hover:border-slate-200 dark:border-slate-800 dark:bg-slate-900"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-semibold">{ticket.subject}</p>
                  {ticket.unreadCount > 0 && (
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                      {ticket.unreadCount}
                    </span>
                  )}
                </div>
                <p className="mt-1 truncate text-xs text-slate-500">
                  {ticket.user.name || ticket.user.email} - {ticket.user.plan}
                </p>
                {ticket.status === "RESOLVED" && ticket.deleteAfter && (
                  <p className="mt-1 truncate text-[11px] text-amber-600">
                    Auto delete: {new Date(ticket.deleteAfter).toLocaleString()}
                  </p>
                )}
                {ticket.lastMessage && (
                  <p className="mt-1 truncate text-xs text-slate-500">
                    {ticket.lastMessage.senderType}: {ticket.lastMessage.body}
                  </p>
                )}
              </button>
            ))
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/80 xl:col-span-2">
        {!selectedId ? (
          <p className="text-sm text-slate-500">Select a ticket to view details.</p>
        ) : detailLoading ? (
          <p className="text-sm text-slate-500">Loading ticket...</p>
        ) : !detail ? (
          <p className="text-sm text-slate-500">Ticket not found.</p>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold">{detail.subject}</h3>
                <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold dark:bg-slate-800">
                  {detail.status}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                {detail.user.name || "-"} ({detail.user.email}) - Plan: {detail.user.plan}
              </p>
              {detail.status === "RESOLVED" && detail.deleteAfter && (
                <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
                  This ticket will auto-delete on {new Date(detail.deleteAfter).toLocaleString()}.
                </p>
              )}
            </div>

            <div className="max-h-[420px] space-y-3 overflow-auto rounded-xl border border-slate-200 p-3 dark:border-slate-800">
              {detail.messages.map((message) => (
                <div
                  key={message.id}
                  className={`rounded-xl border p-3 ${
                    message.senderType === "ADMIN"
                      ? "border-violet-200 bg-violet-50 dark:border-violet-800 dark:bg-violet-950/40"
                      : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                  }`}
                >
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    {message.senderType}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm">{message.body}</p>
                  {message.attachments.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {message.attachments.map((attachment) => (
                        <a
                          key={attachment.id}
                          href={`/api/support/tickets/${detail.id}/attachments/${attachment.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="block text-xs text-violet-700 underline dark:text-violet-300"
                        >
                          {attachment.originalName} ({formatSize(attachment.sizeBytes)})
                        </a>
                      ))}
                    </div>
                  )}
                  <p className="mt-2 text-[11px] text-slate-500">
                    {new Date(message.createdAt).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => updateStatus("CREATED")}
                disabled={saving}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
              >
                Mark Created
              </button>
              <button
                onClick={() => updateStatus("IN_PROGRESS")}
                disabled={saving}
                className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700"
              >
                Mark In Progress
              </button>
              <button
                onClick={() => updateStatus("RESOLVED")}
                disabled={saving}
                className="rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700"
              >
                Resolve (Delete After 2 Days)
              </button>
            </div>

            <div className="space-y-2">
              <textarea
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="Write admin response..."
                className="h-28 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <button
                onClick={sendReply}
                disabled={saving}
                className="rounded-xl bg-[linear-gradient(to_right,#432371,#faae7b)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-70"
              >
                {saving ? "Saving..." : "Send Reply"}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
