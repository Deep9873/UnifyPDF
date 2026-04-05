import { prisma } from "@/lib/prisma";
import { PDF_TOOLS } from "@/lib/constants";

const ALL_TOOL_IDS = PDF_TOOLS.map((tool) => tool.id);

export async function getEnabledPublicToolIds(): Promise<string[]> {
  try {
    const settings = await prisma.toolSetting.findMany({
      where: { toolKey: { in: ALL_TOOL_IDS } },
      select: { toolKey: true, enabled: true },
    });

    if (settings.length === 0) {
      return ALL_TOOL_IDS;
    }

    const byKey = new Map(settings.map((setting) => [setting.toolKey, setting.enabled]));

    return ALL_TOOL_IDS.filter((toolId) => byKey.get(toolId) !== false);
  } catch (error) {
    console.error("Public tool catalog fallback (DB unavailable):", error);
    return ALL_TOOL_IDS;
  }
}
