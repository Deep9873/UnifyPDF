import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

import("./server.ts").catch((error) => {
  console.error("Failed to start worker:", error);
  process.exit(1);
});
