"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import {
    Menu,
    X,
    ChevronDown,
    LayoutDashboard,
    LogOut,
    Search,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { APP_NAME } from "@/lib/constants";
import siteLogo from "@/app/logo.png";
import { usePathname, useRouter } from "next/navigation";
import { useUserStore } from "@/lib/store";
import { usePublicToolCatalog } from "@/components/providers/public-tool-catalog-provider";

export function Navbar() {
    const router = useRouter();
    const pathname = usePathname();
    const [isScrolled, setIsScrolled] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isToolsOpen, setIsToolsOpen] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [authChecked, setAuthChecked] = useState(false);
    const [globalSearch, setGlobalSearch] = useState("");
    const [desktopSearchOpen, setDesktopSearchOpen] = useState(false);
    const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
    const [ticketUnread, setTicketUnread] = useState(0);
    const desktopSearchRef = useRef<HTMLDivElement | null>(null);
    const mobileSearchRef = useRef<HTMLDivElement | null>(null);
    const user = useUserStore((s) => s.user);
    const setUser = useUserStore((s) => s.setUser);
    const clearUser = useUserStore((s) => s.clearUser);
    const { tools } = usePublicToolCatalog();
    const isAdmin = String(user?.adminRole || "").includes("ADMIN");
    const dashboardHref = isAdmin ? "/admin" : "/dashboard";

    const openToolsSearch = () => {
        const q = globalSearch.trim();
        const href = q ? `/tools?q=${encodeURIComponent(q)}` : "/tools";
        setIsMobileMenuOpen(false);
        setDesktopSearchOpen(false);
        setMobileSearchOpen(false);
        setIsToolsOpen(false);
        router.push(href);
    };

    const searchResults = useMemo(() => {
        const q = globalSearch.trim().toLowerCase();
        if (!q) return [];
        return tools.filter((tool) =>
            `${tool.name} ${tool.description} ${tool.id} ${tool.category}`.toLowerCase().includes(q)
        ).slice(0, 8);
    }, [globalSearch, tools]);

    const handleLogout = async () => {
        if (isLoggingOut) return;
        setIsLoggingOut(true);
        try {
            await fetch("/api/auth/logout", {
                method: "POST",
                credentials: "include",
            });
        } catch {
            // Ignore network errors and clear local session state anyway.
        } finally {
            clearUser();
            setIsLoggingOut(false);
            setIsMobileMenuOpen(false);
            router.push("/");
            router.refresh();
        }
    };

    useEffect(() => {
        const handleScroll = () => setIsScrolled(window.scrollY > 10);
        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    useEffect(() => {
        let mounted = true;
        const check = async () => {
            try {
                const res = await fetch("/api/auth/me", { cache: "no-store", credentials: "include" });
                const data = await res.json().catch(() => null);
                if (!mounted) return;
                if (data?.user) {
                    setUser(data.user);
                } else if (!useUserStore.getState().user) {
                    clearUser();
                }
            } catch {
                // Keep previous state during temporary request failures.
            } finally {
                if (mounted) setAuthChecked(true);
            }
        };
        check();
        return () => {
            mounted = false;
        };
    }, [setUser, clearUser]);

    useEffect(() => {
        let mounted = true;
        const loadTicketUnread = async () => {
            try {
                const res = await fetch("/api/support/tickets/unread-count", {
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
        loadTicketUnread();
        const timer = setInterval(loadTicketUnread, 30000);
        return () => {
            mounted = false;
            clearInterval(timer);
        };
    }, [user?.id]);

    useEffect(() => {
        if (!pathname.startsWith("/tools")) return;
        if (typeof window === "undefined") return;
        const q = new URLSearchParams(window.location.search).get("q") || "";
        setGlobalSearch((prev) => (prev === q ? prev : q));
    }, [pathname]);

    useEffect(() => {
        const onPointerDown = (event: MouseEvent) => {
            const target = event.target as Node;
            if (desktopSearchRef.current && !desktopSearchRef.current.contains(target)) {
                setDesktopSearchOpen(false);
            }
            if (mobileSearchRef.current && !mobileSearchRef.current.contains(target)) {
                setMobileSearchOpen(false);
            }
        };
        document.addEventListener("mousedown", onPointerDown);
        return () => document.removeEventListener("mousedown", onPointerDown);
    }, []);

    return (
        <motion.nav
            initial={{ y: -100 }}
            animate={{ y: 0 }}
            className={cn(
                "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
                isScrolled
                    ? "bg-white/80 backdrop-blur-xl shadow-soft border-b border-gray-200/50"
                    : "bg-transparent"
            )}
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16 lg:h-20">
                    {/* Logo */}
                    <Link href="/" className="flex items-center gap-2 group">
                        <Image
                            src={siteLogo}
                            alt={`${APP_NAME} logo`}
                            width={36}
                            height={36}
                            className="w-9 h-9 rounded-xl object-cover shadow-lg transition-shadow group-hover:shadow-brand-primary/25"
                            priority
                        />
                        <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-brand-primary to-brand-secondary">
                            {APP_NAME}
                        </span>
                    </Link>

                    {/* Desktop Nav */}
                    <div className="hidden lg:flex items-center gap-1">
                        <div
                            className="relative"
                            onMouseEnter={() => setIsToolsOpen(true)}
                            onMouseLeave={() => setIsToolsOpen(false)}
                        >
                            <button className="flex items-center gap-1 px-4 py-2 text-sm font-medium text-gray-700 hover:text-brand-primary transition-colors rounded-lg hover:bg-gray-100">
                                Tools
                                <ChevronDown className={cn("w-4 h-4 transition-transform", isToolsOpen && "rotate-180")} />
                            </button>
                            <AnimatePresence>
                                {isToolsOpen && (
                                    <motion.div
                                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                        transition={{ duration: 0.2 }}
                                        className="absolute top-full left-0 mt-2 w-[620px] max-w-[calc(100vw-2rem)] rounded-2xl border border-gray-100 bg-white p-4 shadow-glass-lg"
                                    >
                                        <div className="grid grid-cols-3 gap-2">
                                            {tools.slice(0, 12).map((tool) => (
                                                <Link
                                                    key={tool.id}
                                                    href={tool.href}
                                                    className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-100 transition-colors group"
                                                >
                                                    <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center", tool.bgColor)}>
                                                        <tool.icon className={cn("w-5 h-5", tool.color)} />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-medium text-gray-900 group-hover:text-brand-primary transition-colors">
                                                            {tool.name}
                                                        </p>
                                                        <p className="text-xs text-gray-500">
                                                            {tool.description}
                                                        </p>
                                                    </div>
                                                </Link>
                                            ))}
                                        </div>
                                        <div className="mt-3 pt-3 border-t border-gray-200">
                                            <Link
                                                href="/tools"
                                                className="text-sm font-medium text-brand-primary hover:text-[#5a2e91] transition-colors"
                                            >
                                                View all tools {"->"}
                                            </Link>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                        <Link
                            href="/pricing"
                            className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-primary-500 transition-colors rounded-lg hover:bg-gray-100"
                        >
                            Pricing
                        </Link>
                        <Link
                            href="/about"
                            className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-primary-500 transition-colors rounded-lg hover:bg-gray-100"
                        >
                            About
                        </Link>
                        <Link
                            href="/blog"
                            className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-primary-500 transition-colors rounded-lg hover:bg-gray-100"
                        >
                            Blog
                        </Link>
                        <Link
                            href="/contact"
                            className="relative px-4 py-2 text-sm font-medium text-gray-700 hover:text-primary-500 transition-colors rounded-lg hover:bg-gray-100"
                        >
                            Contact
                            {ticketUnread > 0 && (
                                <span className="absolute -right-1 -top-1 rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                    {ticketUnread > 99 ? "99+" : ticketUnread}
                                </span>
                            )}
                        </Link>
                    </div>

                    <div ref={desktopSearchRef} className="hidden lg:block flex-1 max-w-md mx-5">
                        <div className="relative">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                            <input
                                type="text"
                                value={globalSearch}
                                onChange={(e) => {
                                    setGlobalSearch(e.target.value);
                                    setDesktopSearchOpen(true);
                                }}
                                onFocus={() => setDesktopSearchOpen(true)}
                                placeholder="Search PDF tools..."
                                className="w-full rounded-xl border border-gray-200 bg-white/90 py-2.5 pl-9 pr-10 text-sm text-gray-800 outline-none transition focus:border-primary-300 focus:ring-2 focus:ring-primary-100"
                            />
                            <button
                                type="button"
                                onClick={openToolsSearch}
                                aria-label="Search tools"
                                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-[linear-gradient(to_right,#432371,#faae7b)] p-1.5 text-white"
                            >
                                <Search className="h-3.5 w-3.5" />
                            </button>
                        </div>
                        <AnimatePresence>
                            {desktopSearchOpen && globalSearch.trim() && (
                                <motion.div
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: 6 }}
                                    className="absolute mt-2 w-full rounded-2xl border border-gray-200 bg-white p-2 shadow-2xl"
                                >
                                    {searchResults.length > 0 ? (
                                        <div className="max-h-96 space-y-1 overflow-auto">
                                            {searchResults.map((tool) => (
                                                <button
                                                    key={tool.id}
                                                    type="button"
                                                    onClick={() => {
                                                        setDesktopSearchOpen(false);
                                                        setGlobalSearch("");
                                                        router.push(tool.href);
                                                    }}
                                                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-gray-100"
                                                >
                                                    <div className={cn("flex h-9 w-9 items-center justify-center rounded-lg", tool.bgColor)}>
                                                        <tool.icon className={cn("h-4 w-4", tool.color)} />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="truncate text-sm font-semibold text-gray-900">{tool.name}</p>
                                                        <p className="truncate text-xs text-gray-500">{tool.description}</p>
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="px-3 py-2 text-sm text-gray-500">No matching tools.</p>
                                    )}
                                    <button
                                        type="button"
                                        onClick={openToolsSearch}
                                        className="mt-2 w-full rounded-xl bg-gray-50 px-3 py-2 text-xs font-semibold text-brand-primary hover:bg-gray-100"
                                    >
                                        View all results
                                    </button>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Right side */}
                    <div className="flex items-center gap-2">
                        {!authChecked ? null : user ? (
                            <>
                                <Link
                                    href={dashboardHref}
                                    className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 hover:text-brand-primary transition-colors"
                                >
                                    <LayoutDashboard className="h-4 w-4" />
                                    Dashboard
                                </Link>
                                <button
                                    onClick={handleLogout}
                                    disabled={isLoggingOut}
                                    className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 hover:text-red-600 transition-colors disabled:opacity-60"
                                >
                                    <LogOut className="h-4 w-4" />
                                    {isLoggingOut ? "Logging out..." : "Logout"}
                                </button>
                            </>
                        ) : (
                            <>
                                <Link
                                    href="/auth/login"
                                    className="hidden sm:inline-flex px-4 py-2 text-sm font-medium text-gray-700 hover:text-brand-primary transition-colors"
                                >
                                    Sign In
                                </Link>
                                <Link
                                    href="/auth/register"
                                    className="hidden sm:inline-flex px-5 py-2.5 text-sm font-semibold text-white bg-[linear-gradient(to_right,#432371,#faae7b)] rounded-xl hover:shadow-lg hover:shadow-[#432371]/25 transition-all hover:-translate-y-0.5"
                                >
                                    Get Started
                                </Link>
                            </>
                        )}

                        {/* Mobile menu toggle */}
                        <button
                            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                            className="lg:hidden p-2.5 rounded-xl text-gray-600 hover:bg-gray-100 transition-colors"
                        >
                            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile Menu */}
            <AnimatePresence>
                {isMobileMenuOpen && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="lg:hidden bg-white border-b border-gray-200 overflow-hidden"
                    >
                        <div className="px-4 py-4 space-y-2">
                            <div ref={mobileSearchRef} className="mb-3">
                                <div className="relative">
                                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                                    <input
                                        type="text"
                                        value={globalSearch}
                                        onChange={(e) => {
                                            setGlobalSearch(e.target.value);
                                            setMobileSearchOpen(true);
                                        }}
                                        onFocus={() => setMobileSearchOpen(true)}
                                        placeholder="Search PDF tools..."
                                        className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-10 text-sm text-gray-800 outline-none transition focus:border-primary-300 focus:ring-2 focus:ring-primary-100"
                                    />
                                    <button
                                        type="button"
                                        onClick={openToolsSearch}
                                        aria-label="Search tools"
                                        className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-[linear-gradient(to_right,#432371,#faae7b)] p-1.5 text-white"
                                    >
                                        <Search className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                                <AnimatePresence>
                                    {mobileSearchOpen && globalSearch.trim() && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 6 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: 6 }}
                                            className="mt-2 rounded-2xl border border-gray-200 bg-white p-2 shadow-lg"
                                        >
                                            {searchResults.length > 0 ? (
                                                <div className="max-h-72 space-y-1 overflow-auto">
                                                    {searchResults.map((tool) => (
                                                        <button
                                                            key={tool.id}
                                                            type="button"
                                                            onClick={() => {
                                                                setMobileSearchOpen(false);
                                                                setIsMobileMenuOpen(false);
                                                                setGlobalSearch("");
                                                                router.push(tool.href);
                                                            }}
                                                            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-gray-100"
                                                        >
                                                            <div className={cn("flex h-9 w-9 items-center justify-center rounded-lg", tool.bgColor)}>
                                                                <tool.icon className={cn("h-4 w-4", tool.color)} />
                                                            </div>
                                                            <div className="min-w-0">
                                                                <p className="truncate text-sm font-semibold text-gray-900">{tool.name}</p>
                                                                <p className="truncate text-xs text-gray-500">{tool.description}</p>
                                                            </div>
                                                        </button>
                                                    ))}
                                                </div>
                                            ) : (
                                                <p className="px-3 py-2 text-sm text-gray-500">No matching tools.</p>
                                            )}
                                            <button
                                                type="button"
                                                onClick={openToolsSearch}
                                                className="mt-2 w-full rounded-xl bg-gray-50 px-3 py-2 text-xs font-semibold text-brand-primary hover:bg-gray-100"
                                            >
                                                View all results
                                            </button>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                            <Link
                                href="/tools"
                                className="block px-4 py-3 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-100"
                                onClick={() => setIsMobileMenuOpen(false)}
                            >
                                All Tools
                            </Link>
                            <Link
                                href="/pricing"
                                className="block px-4 py-3 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-100"
                                onClick={() => setIsMobileMenuOpen(false)}
                            >
                                Pricing
                            </Link>
                            <Link
                                href="/about"
                                className="block px-4 py-3 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-100"
                                onClick={() => setIsMobileMenuOpen(false)}
                            >
                                About
                            </Link>
                            <Link
                                href="/blog"
                                className="block px-4 py-3 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-100"
                                onClick={() => setIsMobileMenuOpen(false)}
                            >
                                Blog
                            </Link>
                            <Link
                                href="/contact"
                                className="flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-100"
                                onClick={() => setIsMobileMenuOpen(false)}
                            >
                                <span>Contact</span>
                                {ticketUnread > 0 && (
                                    <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white">
                                        {ticketUnread > 99 ? "99+" : ticketUnread}
                                    </span>
                                )}
                            </Link>
                            <div className="pt-2 space-y-2">
                                {!authChecked ? null : user ? (
                                    <>
                                        <Link
                                            href={dashboardHref}
                                            className="block w-full text-center px-4 py-3 rounded-xl text-sm font-medium text-gray-700 border border-gray-200"
                                            onClick={() => setIsMobileMenuOpen(false)}
                                        >
                                            Dashboard
                                        </Link>
                                        <button
                                            onClick={handleLogout}
                                            disabled={isLoggingOut}
                                            className="block w-full text-center px-4 py-3 rounded-xl text-sm font-semibold text-white bg-[linear-gradient(to_right,#432371,#faae7b)] disabled:opacity-60"
                                        >
                                            {isLoggingOut ? "Logging out..." : "Logout"}
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <Link
                                            href="/auth/login"
                                            className="block w-full text-center px-4 py-3 rounded-xl text-sm font-medium text-gray-700 border border-gray-200"
                                            onClick={() => setIsMobileMenuOpen(false)}
                                        >
                                            Sign In
                                        </Link>
                                        <Link
                                            href="/auth/register"
                                            className="block w-full text-center px-4 py-3 rounded-xl text-sm font-semibold text-white bg-[linear-gradient(to_right,#432371,#faae7b)]"
                                            onClick={() => setIsMobileMenuOpen(false)}
                                        >
                                            Get Started
                                        </Link>
                                    </>
                                )}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.nav>
    );
}

