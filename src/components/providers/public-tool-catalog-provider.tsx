"use client";

import { createContext, useContext, useMemo } from "react";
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
  const value = useMemo<PublicToolCatalogContextValue>(() => {
    const enabledIds = enabledToolIds.length
      ? enabledToolIds
      : PDF_TOOLS.map((tool) => tool.id);
    const enabledSet = new Set(enabledIds);

    return {
      enabledToolIds: enabledIds,
      tools: PDF_TOOLS.filter((tool) => enabledSet.has(tool.id)),
      isToolEnabled: (toolId: string) => enabledSet.has(toolId),
    };
  }, [enabledToolIds]);

  return (
    <PublicToolCatalogContext.Provider value={value}>
      {children}
    </PublicToolCatalogContext.Provider>
  );
}

export function usePublicToolCatalog() {
  return useContext(PublicToolCatalogContext);
}
