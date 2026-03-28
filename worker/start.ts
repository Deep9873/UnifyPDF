import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

void import("../src/lib/conversion/libreoffice.ts")
  .then(({ warmLibreOfficeProfiles }) => warmLibreOfficeProfiles())
  .catch((error) => {
    console.warn("LibreOffice warm-up skipped:", error);
  });

import("./server.ts").catch((error) => {
  console.error("Failed to start worker:", error);
  process.exit(1);
});
