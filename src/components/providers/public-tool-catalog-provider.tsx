"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { PDF_TOOLS, Tool } from "@/lib/constants";

type PublicToolCatalogContextValue = {
  enabledToolIds: string[];
  tools: Tool[];
  isToolEnabled: (toolId: string) => boolean;
};

const PublicToolCatalogContext = createContext<PublicToolCatalogContextValue>({
  enabledToolIds: PDF_TOOLS.map((tool) => tool.id),
  tools: PDF_TOOLS,
  isToolEnabled: () => true,
});

export function PublicToolCatalogProvider({
  children,
  enabledToolIds,
}: {
  children: React.ReactNode;
  enabledToolIds: string[];
}) {
  const [liveEnabledToolIds, setLiveEnabledToolIds] = useState(enabledToolIds);

  useEffect(() => {
    setLiveEnabledToolIds(enabledToolIds);
  }, [enabledToolIds]);

  const refreshToolCatalog = useCallback(async () => {
    try {
      const res = await fetch("/api/public/tools", {
        cache: "no-store",
        credentials: "same-origin",
      });
      const json = await res.json().catch(() => null);
      const nextEnabledToolIds = Array.isArray(json?.enabledToolIds)
        ? json.enabledToolIds.filter((id: unknown): id is string => typeof id === "string")
        : null;

      if (!res.ok || !nextEnabledToolIds) return;
      setLiveEnabledToolIds((prev) => {
        const prevKey = prev.join("|");
        const nextKey = nextEnabledToolIds.join("|");
        return prevKey === nextKey ? prev : nextEnabledToolIds;
      });
    } catch {
      // Keep the last known catalog during temporary network or DB issues.
    }
  }, []);

  useEffect(() => {
    refreshToolCatalog();

    const onFocus = () => refreshToolCatalog();
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") refreshToolCatalog();
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === "unifypdf-tool-catalog-updated") refreshToolCatalog();
    };

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("storage", onStorage);
    window.addEventListener("unifypdf:tool-catalog-refresh", onFocus);
    const timer = window.setInterval(refreshToolCatalog, 15000);

    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("unifypdf:tool-catalog-refresh", onFocus);
      window.clearInterval(timer);
    };
  }, [refreshToolCatalog]);

  const value = useMemo<PublicToolCatalogContextValue>(() => {
    const enabledIds = liveEnabledToolIds.length
      ? liveEnabledToolIds
      : PDF_TOOLS.map((tool) => tool.id);
    const enabledSet = new Set(enabledIds);

    return {
      enabledToolIds: enabledIds,
      tools: PDF_TOOLS.filter((tool) => enabledSet.has(tool.id)),
      isToolEnabled: (toolId: string) => enabledSet.has(toolId),
    };
  }, [liveEnabledToolIds]);

  return (
    <PublicToolCatalogContext.Provider value={value}>
      {children}
    </PublicToolCatalogContext.Provider>
  );
}

export function usePublicToolCatalog() {
  return useContext(PublicToolCatalogContext);
}
