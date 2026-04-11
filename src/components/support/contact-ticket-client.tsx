"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Instagram } from "lucide-react";

type TicketSummary = {
  id: string;
  subject: string;
  status: "CREATED" | "IN_PROGRESS" | "RESOLVED";
  createdAt: string;
  updatedAt: string;
  unreadCount: number;
  lastMessage: {
    senderType: "USER" | "ADMIN";
    body: string;
    createdAt: string;
  } | null;
};

type TicketDetail = {
  id: string;
  subject: string;
  status: "CREATED" | "IN_PROGRESS" | "RESOLVED";
  createdAt: string;
  updatedAt: string;
  messages: Array<{
    id: string;
    senderType: "USER" | "ADMIN";
    body: string;
    createdAt: string;
    attachments: Array<{
      id: string;
      originalName: string;
      sizeBytes: number;
    }>;
  }>;
};

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ContactTicketClient({ embedded = false }: { embedded?: boolean }) {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [tickets, setTickets] = useState<TicketSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<TicketDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [followupMessage, setFollowupMessage] = useState("");
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [followupFiles, setFollowupFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const handleFileSelection = (filesList: FileList | null, mode: "new" | "followup") => {
    const files = Array.from(filesList || []).filter((file) => file.size > 0);
    if (files.length > 2) {
      setFileError("Maximum 2 image attachments allowed.");
      if (mode === "new") setNewFiles([]);
      if (mode === "followup") setFollowupFiles([]);
      return;
    }

    setFileError(null);
    if (mode === "new") setNewFiles(files);
    if (mode === "followup") setFollowupFiles(files);
  };

  const checkAuth = async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store", credentials: "include" });
      const json = await res.json().catch(() => null);
      setAuthed(Boolean(res.ok && json?.user));
    } catch {
      setAuthed(false);
    }
  };

  const loadTickets = async (preserve = true) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/support/tickets", { cache: "no-store", credentials: "include" });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(json?.error || "Failed to load tickets.");
        setTickets([]);
        return;
      }
      const next = (json?.tickets || []) as TicketSummary[];
      setTickets(next);
      if (!preserve || !selectedId || !next.some((t) => t.id === selectedId)) {
        setSelectedId(next[0]?.id || null);
      }
    } finally {
      setLoading(false);
    }
  };

  const loadDetail = async (id: string) => {
    setDetailLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/support/tickets/${id}`, { cache: "no-store", credentials: "include" });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(json?.error || "Failed to load ticket detail.");
        setDetail(null);
        return;
      }
      setDetail(json.ticket as TicketDetail);
      await fetch(`/api/support/tickets/${id}/read`, {
        method: "POST",
        credentials: "include",
      }).catch(() => undefined);
      loadTickets(true);
    } finally {
      setDetailLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (!authed) return;
    loadTickets(false);
    const timer = setInterval(() => loadTickets(true), 30000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authed]);

  useEffect(() => {
    if (!selectedId || !authed) {
      setDetail(null);
      return;
    }
    loadDetail(selectedId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, authed]);

  const unreadTotal = useMemo(
    () => tickets.reduce((sum, ticket) => sum + (ticket.unreadCount || 0), 0),
    [tickets]
  );

  const submitTicket = async () => {
    setSaving(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("subject", subject);
      form.append("message", message);
      newFiles.forEach((file) => form.append("attachments", file));

      const res = await fetch("/api/support/tickets", {
        method: "POST",
        credentials: "include",
        body: form,
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(json?.error || "Failed to create ticket.");
        return;
      }

      setSubject("");
      setMessage("");
      setNewFiles([]);
      await loadTickets(false);
      if (json?.ticketId) {
        setSelectedId(json.ticketId);
      }
    } finally {
      setSaving(false);
    }
  };

  const submitFollowup = async () => {
    if (!selectedId) return;
    setSaving(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("message", followupMessage);
      followupFiles.forEach((file) => form.append("attachments", file));
      const res = await fetch(`/api/support/tickets/${selectedId}/messages`, {
        method: "POST",
        credentials: "include",
        body: form,
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(json?.error || "Failed to send follow-up.");
        return;
      }
      setFollowupMessage("");
      setFollowupFiles([]);
      await loadDetail(selectedId);
      await loadTickets(true);
    } finally {
      setSaving(false);
    }
  };

  if (authed === false) {
    return (
      <div className={`mx-auto max-w-4xl px-4 pb-4 ${embedded ? "pt-0 sm:px-0 lg:px-0" : "pt-28 sm:px-6 lg:px-8"}`}>
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <h2 className={`${embedded ? "text-2xl" : "text-4xl"} font-black text-slate-900`}>Contact Support</h2>
          <p className="mt-4 text-slate-600">
            Use the support email or Instagram for quick questions. The full ticket system is available for logged-in users and is the best option when you need follow up or file-specific help.
          </p>
          <a
            href="mailto:unifypdfsupport@gmail.com"
            className="mt-4 inline-flex rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            Email unifypdfsupport@gmail.com
          </a>
          <Link
            href="https://instagram.com/unifypdf"
            target="_blank"
            rel="noreferrer"
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[linear-gradient(to_right,#432371,#faae7b)] px-5 py-3 text-sm font-semibold text-white"
          >
            <Instagram className="h-4 w-4" />
            Contact @unifypdf
          </Link>
        </div>
      </div>
    );
  }

  if (authed === null) {
    return (
      <div className={`mx-auto max-w-6xl px-4 pb-4 ${embedded ? "pt-0 sm:px-0 lg:px-0" : "pt-28 sm:px-6 lg:px-8"}`}>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Loading support dashboard...
        </div>
      </div>
    );
  }

  return (
    <div
      className={`mx-auto grid max-w-6xl grid-cols-1 gap-4 px-4 pb-4 ${
        embedded ? "pt-0 sm:px-0 lg:grid-cols-3 lg:px-0" : "pt-28 sm:px-6 lg:grid-cols-3 lg:px-8"
      }`}
    >
      <section className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-1">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">My Tickets</h2>
          <span className="rounded-full bg-slate-100 px-2 py-1 text-[11px] text-slate-700">
            {unreadTotal} unread
          </span>
        </div>
        {loading ? (
          <p className="text-sm text-slate-500">Loading tickets...</p>
        ) : tickets.length === 0 ? (
          <p className="text-sm text-slate-500">No tickets yet.</p>
        ) : (
          <div className="space-y-2">
            {tickets.map((ticket) => (
              <button
                key={ticket.id}
                onClick={() => setSelectedId(ticket.id)}
                className={`w-full rounded-xl border px-3 py-2 text-left ${
                  selectedId === ticket.id ? "border-violet-300 bg-violet-50" : "border-slate-100 bg-white"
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
                <p className="mt-1 text-[11px] text-slate-500">{ticket.status}</p>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-2">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Create New Ticket</h2>
          <p className="text-sm text-slate-500">Max 2 image attachments (PNG/JPG/WebP), each up to 5MB.</p>
        </div>
        <input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Subject (example: PPT to PDF fails on large file)"
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
        />
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Describe your issue in detail..."
          className="h-28 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
        />
        <input
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => handleFileSelection(e.target.files, "new")}
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
        />
        {newFiles.length > 0 && (
          <p className="text-xs text-slate-500">
            {newFiles.map((file) => `${file.name} (${formatSize(file.size)})`).join(", ")}
          </p>
        )}
        <button
          onClick={submitTicket}
          disabled={saving}
          className="rounded-xl bg-[linear-gradient(to_right,#432371,#faae7b)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-70"
        >
          {saving ? "Submitting..." : "Create Ticket"}
        </button>

        {error && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </p>
        )}
        {fileError && (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-700">
            {fileError}
          </p>
        )}

        {selectedId && (
          <div className="space-y-3 border-t border-slate-200 pt-4">
            <h3 className="text-base font-bold text-slate-900">Ticket Conversation</h3>
            {detailLoading ? (
              <p className="text-sm text-slate-500">Loading conversation...</p>
            ) : !detail ? (
              <p className="text-sm text-slate-500">Select a ticket from left panel.</p>
            ) : (
              <>
                <div className="max-h-72 space-y-2 overflow-auto rounded-xl border border-slate-200 p-3">
                  {detail.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-xl border p-3 ${
                        msg.senderType === "ADMIN" ? "border-violet-200 bg-violet-50" : "border-slate-200 bg-white"
                      }`}
                    >
                      <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{msg.senderType}</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-slate-800">{msg.body}</p>
                      {msg.attachments.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {msg.attachments.map((attachment) => (
                            <a
                              key={attachment.id}
                              href={`/api/support/tickets/${detail.id}/attachments/${attachment.id}`}
                              target="_blank"
                              rel="noreferrer"
                              className="block text-xs text-violet-700 underline"
                            >
                              {attachment.originalName} ({formatSize(attachment.sizeBytes)})
                            </a>
                          ))}
                        </div>
                      )}
                      <p className="mt-2 text-[11px] text-slate-500">{new Date(msg.createdAt).toLocaleString()}</p>
                    </div>
                  ))}
                </div>

                <textarea
                  value={followupMessage}
                  onChange={(e) => setFollowupMessage(e.target.value)}
                  placeholder="Write follow-up message..."
                  className="h-24 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => handleFileSelection(e.target.files, "followup")}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                />
                {followupFiles.length > 0 && (
                  <p className="text-xs text-slate-500">
                    {followupFiles.map((file) => `${file.name} (${formatSize(file.size)})`).join(", ")}
                  </p>
                )}
                <button
                  onClick={submitFollowup}
                  disabled={saving}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-70"
                >
                  {saving ? "Sending..." : "Send Follow-up"}
                </button>
              </>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
