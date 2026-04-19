import { NextResponse } from "next/server";
import { PDF_TOOLS } from "@/lib/constants";
import { getEnabledPublicToolIds } from "@/lib/public-tool-catalog";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const noStoreHeaders = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
};

export async function GET() {
  const enabledToolIds = await getEnabledPublicToolIds();
  const enabledSet = new Set(enabledToolIds);

  return NextResponse.json(
    {
      enabledToolIds,
      tools: PDF_TOOLS.filter((tool) => enabledSet.has(tool.id)).map((tool) => ({
        id: tool.id,
        name: tool.name,
        description: tool.description,
        href: tool.href,
        category: tool.category,
      })),
    },
    { headers: noStoreHeaders }
  );
}
