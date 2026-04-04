"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  CreditCard,
  Files,
  Settings2,
  FileText,
  Shield,
  BarChart3,
  Bell,
  Wrench,
  LifeBuoy,
  AlertTriangle,
  Menu,
  X,
  Sun,
  Moon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/subscriptions", label: "Subscriptions", icon: CreditCard },
  { href: "/admin/files", label: "Files & Tools", icon: Files },
  { href: "/admin/tools", label: "Tool Controls", icon: Settings2 },
  { href: "/admin/content", label: "Content & SEO", icon: FileText },
  { href: "/admin/security", label: "Security", icon: Shield },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/notifications", label: "Notifications", icon: Bell },
  { href: "/admin/tickets", label: "Tickets", icon: LifeBuoy },
  { href: "/admin/errors", label: "Errors", icon: AlertTriangle },
  { href: "/admin/system", label: "Advanced", icon: Wrench },
];

export function AdminShell({
  children,
  title,
}: {
  children: React.ReactNode;
  title?: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [ticketUnread, setTicketUnread] = useState(0);
  const { setTheme, theme } = useTheme();

  const current = useMemo(() => navItems.find((item) => item.href === pathname), [pathname]);

  useEffect(() => {
    let mounted = true;
    const loadUnread = async () => {
      try {
        const res = await fetch("/api/admin/tickets/unread-count", {
          cache: "no-store",
          credentials: "include",
        });
        const json = await res.json().catch(() => null);
        if (!mounted) return;
        setTicketUnread(Number(json?.unread || 0));
      } catch {
        if (!mounted) return;
        setTicketUnread(0);
      }
    };
    loadUnread();
    const timer = setInterval(loadUnread, 30000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0F172A] dark:text-slate-100">
      <div className="mx-auto flex w-full max-w-[1600px]">
        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-40 w-72 border-r border-slate-200 bg-white/85 backdrop-blur-xl transition-transform dark:border-slate-800 dark:bg-slate-900/80 lg:relative lg:translate-x-0",
            open ? "translate-x-0" : "-translate-x-full"
          )}
        >
          <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
            <Link href="/admin" className="font-semibold tracking-tight">
              UnifyPDF Admin
            </Link>
            <button
              onClick={() => setOpen(false)}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <nav className="space-y-1 p-3">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-[linear-gradient(to_right,#432371,#faae7b)] text-white"
                      : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  <span>{item.label}</span>
                  {item.href === "/admin/tickets" && ticketUnread > 0 && (
                    <span
                      className={cn(
                        "ml-auto min-w-6 rounded-full px-1.5 py-0.5 text-center text-[10px] font-bold",
                        active ? "bg-white/20 text-white" : "bg-rose-100 text-rose-700"
                      )}
                    >
                      {ticketUnread > 99 ? "99+" : ticketUnread}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </aside>

        {open && (
          <button
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-30 bg-black/40 lg:hidden"
            aria-label="Close navigation"
          />
        )}

        <main className="w-full flex-1">
          <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/85 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/80 sm:px-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setOpen(true)}
                  className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Admin Panel
                  </p>
                  <h1 className="text-lg font-semibold">{title ?? current?.label ?? "Overview"}</h1>
                </div>
              </div>
              <button
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </header>

          <div className="p-4 sm:p-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
