import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

process.on("uncaughtException", (error) => {
  console.error("Worker uncaught exception:", error);
});

process.on("unhandledRejection", (reason) => {
  console.error("Worker unhandled rejection:", reason);
});

void import("../src/lib/conversion/libreoffice.ts")
  .then(({ warmLibreOfficeProfiles }) => warmLibreOfficeProfiles())
  .catch((error) => {
    console.warn("LibreOffice warm-up skipped:", error);
  });

import("./server.ts").catch((error) => {
  console.error("Failed to start worker:", error);
  process.exit(1);
});
