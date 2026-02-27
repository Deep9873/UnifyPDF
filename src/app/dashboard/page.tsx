"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  LayoutDashboard,
  Settings,
  LogOut,
  Crown,
  Sparkles,
  BarChart3,
  Clock,
  Files,
  Menu,
  X,
  ChevronRight,
  ChevronDown,
  Search,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PDF_TOOLS } from "@/lib/constants";
import { ToolCard } from "@/components/ui/tool-card";
import { Footer } from "@/components/layout/footer";
import siteLogo from "@/app/logo.png";
import { useUserStore } from "@/lib/store";

type DashboardOverview = {
  user: {
    id: string;
    email: string;
    name: string | null;
    plan: "FREE" | "PRO";
    proExpiresAt: string | null;
    subscriptionDaysLeft: number | null;
    dailyUses: number;
    dailyLimit: number | null;
    dailyLeft: number | null;
    lastLoginAt: string | null;
  };
  stats: {
    filesProcessed: number;
    totalStorageBytes: number;
    toolsUsedCount: number;
  };
  recentFiles: Array<{
    id: string;
    toolUsed: string;
    originalName: string;
    fileSize: number;
    status: string;
    createdAt: string;
  }>;
  topTools: Array<{
    tool: string;
    count: number;
  }>;
};

const sidebarItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard", active: true },
  { icon: Files, label: "My Files", href: "/dashboard/files", active: false },
  { icon: BarChart3, label: "Usage", href: "/dashboard/usage", active: false },
  { icon: Settings, label: "Settings", href: "/dashboard/settings", active: false },
];

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

export default function DashboardPage() {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [showProWelcome, setShowProWelcome] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [platformToolRank, setPlatformToolRank] = useState<Map<string, number>>(new Map());
  const [toolSearch, setToolSearch] = useState("");
  const profileMenuRef = useRef<HTMLDivElement | null>(null);
  const previousPlanRef = useRef<"FREE" | "PRO" | null>(null);
  const clearUser = useUserStore((s) => s.clearUser);
  const setUser = useUserStore((s) => s.setUser);

  const fetchOverview = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/dashboard/overview", {
        cache: "no-store",
        credentials: "include",
      });
      const raw = await res.text();
      const json = raw ? JSON.parse(raw) : {};
      if (res.ok) {
        setData(json);
        if (json?.user) {
          setUser({
            id: json.user.id,
            email: json.user.email,
            name: json.user.name,
            plan: json.user.plan,
            adminRole: "NONE",
            dailyUses: json.user.dailyUses,
          });
        }
      } else {
        if (res.status === 401 || res.status === 403) {
          clearUser();
          router.push("/auth/login");
        }
        setData(null);
      }
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
    const timer = setInterval(fetchOverview, 30000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let mounted = true;
    const loadPlatformRanking = async () => {
      try {
        const res = await fetch("/api/public/tools/popular", { cache: "no-store" });
        const json = await res.json().catch(() => null);
        if (!mounted) return;
        const rank = new Map<string, number>();
        (json?.tools || []).forEach((item: { tool: string }, index: number) =>
          rank.set(item.tool, index)
        );
        setPlatformToolRank(rank);
      } catch {
        // Ignore and keep default order.
      }
    };

    loadPlatformRanking();
    const timer = setInterval(loadPlatformRanking, 60_000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!profileMenuRef.current) return;
      if (!profileMenuRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!data?.user) return;
    const { id, plan } = data.user;
    const localStorageKey = `unifypdf-pro-welcome:${id}`;
    const alreadyShown =
      typeof window !== "undefined" && window.localStorage.getItem(localStorageKey) === "1";

    const upgradedNow = previousPlanRef.current === "FREE" && plan === "PRO";
    const firstSeenAsPro = previousPlanRef.current === null && plan === "PRO" && !alreadyShown;

    if ((upgradedNow || firstSeenAsPro) && !alreadyShown) {
      setShowProWelcome(true);
    }

    previousPlanRef.current = plan;
  }, [data?.user]);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    } catch {
      // Ignore network errors and clear local state anyway.
    } finally {
      clearUser();
      setLoggingOut(false);
      setProfileMenuOpen(false);
      router.push("/");
      router.refresh();
    }
  };

  const closeProWelcome = () => {
    if (data?.user?.id && typeof window !== "undefined") {
      window.localStorage.setItem(`unifypdf-pro-welcome:${data.user.id}`, "1");
    }
    setShowProWelcome(false);
  };

  const recentActivity = useMemo(
    () =>
      (data?.recentFiles || []).slice(0, 6).map((item) => ({
        id: item.id,
        tool: item.toolUsed,
        time: new Date(item.createdAt).toLocaleString(),
        files: 1,
        status: item.status.toLowerCase(),
      })),
    [data]
  );

  const dashboardTools = useMemo(() => {
    const normalized = toolSearch.trim().toLowerCase();
    const sorted = [...PDF_TOOLS]
      .sort((a, b) => {
        const ar = platformToolRank.has(a.id)
          ? platformToolRank.get(a.id)!
          : Number.MAX_SAFE_INTEGER;
        const br = platformToolRank.has(b.id)
          ? platformToolRank.get(b.id)!
          : Number.MAX_SAFE_INTEGER;
        if (ar !== br) return ar - br;
        return a.name.localeCompare(b.name);
      });

    if (!normalized) {
      return sorted.slice(0, 8);
    }

    return sorted
      .filter((tool) =>
        `${tool.name} ${tool.description} ${tool.id} ${tool.category}`
          .toLowerCase()
          .includes(normalized)
      )
      .slice(0, 12);
  }, [platformToolRank, toolSearch]);

  const isPro = data?.user.plan === "PRO";

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 transform transition-transform duration-300 lg:relative lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex items-center justify-between h-16 px-6 border-b border-gray-200">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src={siteLogo}
              alt="UnifyPDF logo"
              width={32}
              height={32}
              className="w-8 h-8 rounded-lg object-cover"
              priority
            />
            <span className="text-lg font-bold gradient-text">UnifyPDF</span>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-gray-100"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <nav className="p-4 space-y-1">
          {sidebarItems.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all",
                item.active ? "bg-primary-50 text-primary-600" : "text-gray-600 hover:bg-gray-100"
              )}
            >
              <item.icon className="w-5 h-5" />
              {item.label}
            </Link>
          ))}
        </nav>

        {!isPro && (
          <div className="px-4 pb-4">
            <div className="rounded-2xl bg-gradient-to-br from-primary-500 to-secondary-500 p-4 text-white">
              <Crown className="mb-2 h-5 w-5" />
              <p className="text-sm font-semibold">Go Pro</p>
              <p className="mt-1 text-xs text-white/85">
                Unlock bulk uploads, priority processing, and unlimited operations.
              </p>
              <Link
                href="/pricing"
                className="mt-3 block rounded-xl bg-white/20 px-3 py-2 text-center text-xs font-semibold backdrop-blur hover:bg-white/30"
              >
                Buy Pro
              </Link>
            </div>
          </div>
        )}

        <div className="absolute bottom-0 left-0 right-0 p-4">
          <p className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 text-xs text-gray-500">
            Manage your account from the profile menu in the top-right corner.
          </p>
        </div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/30 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <div className="flex-1 min-w-0">
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-gray-100"
            >
              <Menu className="w-5 h-5 text-gray-500" />
            </button>
            <h1 className="text-lg font-semibold text-gray-900">Dashboard</h1>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/contact"
              className="hidden sm:inline-flex items-center rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-600"
            >
              Contact Us
            </Link>
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-accent-50 text-accent-600 text-xs font-medium">
              <span className="w-2 h-2 bg-accent-500 rounded-full animate-pulse" />
              {data?.user.plan || "FREE"} Plan
            </div>
            <div ref={profileMenuRef} className="relative">
              <button
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-2 py-1.5 transition hover:border-primary-300 hover:bg-primary-50"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-secondary-400 flex items-center justify-center text-white text-sm font-bold">
                  {(data?.user.name || data?.user.email || "U").slice(0, 1).toUpperCase()}
                </div>
                <ChevronDown className="h-4 w-4 text-gray-500" />
              </button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.98 }}
                    className="absolute right-0 z-50 mt-2 w-64 rounded-2xl border border-gray-200 bg-white p-2 shadow-xl"
                  >
                    <div className="rounded-xl px-3 py-2">
                      <p className="text-sm font-semibold text-gray-900 truncate">
                        {data?.user.name || "User"}
                      </p>
                      <p className="text-xs text-gray-500 truncate">{data?.user.email}</p>
                    </div>
                    <div className="my-1 h-px bg-gray-100" />
                    <Link
                      href="/dashboard/settings"
                      className="flex items-center justify-between rounded-xl px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={() => setProfileMenuOpen(false)}
                    >
                      Account Settings
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                    <button
                      onClick={handleLogout}
                      disabled={loggingOut}
                      className="mt-1 flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-60"
                    >
                      {loggingOut ? "Logging out..." : "Log Out"}
                      <LogOut className="h-4 w-4" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <main className="p-6 lg:p-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {[
              {
                label: "Files Processed",
                value: loading ? "..." : String(data?.stats.filesProcessed || 0),
                icon: Files,
                color: "text-primary-500",
              },
              {
                label: "Daily Uses Left",
                value: loading
                  ? "..."
                  : data?.user.dailyLimit === null
                  ? "Unlimited"
                  : `${data?.user.dailyLeft ?? 0}/${data?.user.dailyLimit ?? 0}`,
                icon: BarChart3,
                color: "text-accent-500",
              },
              {
                label: "Storage Used",
                value: loading ? "..." : formatBytes(data?.stats.totalStorageBytes || 0),
                icon: Clock,
                color: "text-secondary-500",
              },
              {
                label: "Pro Days Left",
                value: loading
                  ? "..."
                  : data?.user.plan === "PRO"
                  ? data?.user.subscriptionDaysLeft === null
                    ? "No expiry"
                    : String(data?.user.subscriptionDaysLeft)
                  : "Free Plan",
                icon: Crown,
                color: "text-purple-500",
              },
            ].map((stat) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-5 rounded-2xl bg-white border border-gray-200"
              >
                <div className="flex items-center justify-between mb-3">
                  <stat.icon className={cn("w-5 h-5", stat.color)} />
                </div>
                <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                <p className="text-sm text-gray-500">{stat.label}</p>
              </motion.div>
            ))}
          </div>

          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Quick Access</h2>
              <Link href="/tools" className="text-sm text-primary-500 hover:text-primary-600 flex items-center gap-1">
                All tools <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="mb-4 max-w-xl">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  value={toolSearch}
                  onChange={(e) => setToolSearch(e.target.value)}
                  placeholder="Search tools in dashboard..."
                  className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-10 text-sm text-gray-800 outline-none transition focus:border-primary-300 focus:ring-2 focus:ring-primary-100"
                />
                {toolSearch && (
                  <button
                    onClick={() => setToolSearch("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-gray-400 hover:bg-gray-100"
                    aria-label="Clear search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <p className="mt-2 text-xs text-gray-500">
                {dashboardTools.length} tool{dashboardTools.length === 1 ? "" : "s"} shown
              </p>
            </div>
            {dashboardTools.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {dashboardTools.map((tool, i) => (
                  <ToolCard key={tool.id} tool={tool} index={i} />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-8 text-center">
                <p className="text-sm font-semibold text-gray-700">No tools matched your search</p>
                <p className="mt-1 text-xs text-gray-500">Try a broader keyword.</p>
              </div>
            )}
          </div>

          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h2>
            <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
              {loading ? (
                <div className="px-5 py-4 text-sm text-gray-500">Loading activity...</div>
              ) : recentActivity.length === 0 ? (
                <div className="px-5 py-4 text-sm text-gray-500">
                  No activity yet. Process a file to see it here.
                </div>
              ) : (
                recentActivity.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between px-5 py-4 border-b border-gray-100 last:border-0"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-accent-500 rounded-full" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">{item.tool}</p>
                        <p className="text-xs text-gray-500">{item.time}</p>
                      </div>
                    </div>
                    <span className="text-xs font-medium text-accent-500 bg-accent-50 px-2.5 py-1 rounded-full">
                      {item.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </main>
        <Footer />
      </div>

      <AnimatePresence>
        {showProWelcome && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] grid place-items-center bg-slate-900/55 p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              className="w-full max-w-lg rounded-3xl border border-white/20 bg-white p-6 shadow-2xl"
            >
              <div className="mb-4 inline-flex rounded-xl bg-gradient-to-r from-primary-500 to-secondary-500 p-2 text-white">
                <Sparkles className="h-5 w-5" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900">Congratulations, you are now Pro</h3>
              <p className="mt-2 text-sm text-gray-600">
                Your account is upgraded. Premium capabilities are active now.
              </p>

              <div className="mt-5 grid gap-2 rounded-2xl border border-gray-100 bg-gray-50 p-4 text-sm text-gray-700">
                <p>Unlimited daily operations</p>
                <p>Bulk file processing</p>
                <p>Priority processing queue</p>
                <p>Higher file size limits</p>
              </div>

              <div className="mt-5 flex gap-2">
                <button
                  onClick={closeProWelcome}
                  className="rounded-xl bg-[linear-gradient(to_right,#432371,#faae7b)] px-4 py-2 text-sm font-semibold text-white"
                >
                  Start Using Pro
                </button>
                <Link
                  href="/tools"
                  onClick={closeProWelcome}
                  className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700"
                >
                  Explore Tools
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
