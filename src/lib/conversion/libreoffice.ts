import { spawn } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { getEnvInt } from "@/lib/server/runtime-env";

export const LIBREOFFICE_SETUP_MESSAGE =
  "Required conversion dependency is unavailable on the server.";

type LibreOfficeAttempt = {
  convertTo: string;
  extraArgs?: string[];
};

type ConvertOptions = {
  inputPath: string;
  outputDir: string;
  expectedOutputPath: string;
  attempts: LibreOfficeAttempt[];
  timeoutMs?: number;
  retriesPerCandidate?: number;
};

const DEFAULT_TIMEOUT_MS = getEnvInt("PDF_TOOL_TIMEOUT_LIBREOFFICE_MS", 180_000, 30_000, 600_000);

function getSofficeCandidates(): string[] {
  const envPath = process.env.LIBREOFFICE_PATH?.trim();
  const candidates: string[] = [];

  if (envPath) {
    if (existsSync(envPath) && statSync(envPath).isDirectory()) {
      if (process.platform === "win32") {
        candidates.push(path.join(envPath, "soffice.com"), path.join(envPath, "soffice.exe"));
      } else {
        candidates.push(path.join(envPath, "soffice"), path.join(envPath, "libreoffice"));
      }
    } else {
      candidates.push(envPath);
    }
  }

  if (process.platform === "win32") {
    candidates.push(
      "soffice.com",
      "soffice.exe",
      "soffice",
      "C:\\Program Files\\LibreOffice\\program\\soffice.com",
      "C:\\Program Files\\LibreOffice\\program\\soffice.exe",
      "C:\\Program Files (x86)\\LibreOffice\\program\\soffice.com",
      "C:\\Program Files (x86)\\LibreOffice\\program\\soffice.exe"
    );
  } else {
    candidates.push("soffice", "libreoffice");
  }

  return [...new Set(candidates)];
}

async function runSofficeOnce(sofficePath: string, args: string[], timeoutMs: number): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(sofficePath, args, {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
      shell: false,
    });

    let stderr = "";
    let stdout = "";
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error("Conversion timed out"));
    }, timeoutMs);

    child.stderr.on("data", (chunk: Buffer | string) => {
      stderr += chunk.toString();
    });
    child.stdout.on("data", (chunk: Buffer | string) => {
      stdout += chunk.toString();
    });

    child.on("error", (err) => {
      clearTimeout(timer);
      if ((err as NodeJS.ErrnoException).code === "ENOENT") {
        reject(new Error(LIBREOFFICE_SETUP_MESSAGE));
        return;
      }
      reject(err);
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) {
        resolve();
        return;
      }
      const output = `${stderr}\n${stdout}`.trim();
      reject(new Error(output || `LibreOffice exited with code ${code ?? "unknown"}`));
    });
  });
}

async function fileExistsAndHasSize(filepath: string): Promise<boolean> {
  const stat = await fs.stat(filepath).catch(() => null);
  return Boolean(stat && stat.size > 0);
}

export async function convertWithLibreOffice(options: ConvertOptions): Promise<void> {
  const {
    inputPath,
    outputDir,
    expectedOutputPath,
    attempts,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    retriesPerCandidate = 1,
  } = options;

  const candidates = getSofficeCandidates();
  let lastError: unknown = null;

  for (const attempt of attempts) {
    for (const candidate of candidates) {
      const isAbsolute = path.isAbsolute(candidate);
      if (isAbsolute && !existsSync(candidate)) continue;

      for (let retry = 0; retry <= retriesPerCandidate; retry += 1) {
        const profileRoot = await fs.mkdtemp(path.join(os.tmpdir(), "unifypdf-lo-profile-"));
        const profileUri = pathToFileURL(`${profileRoot}${path.sep}`).toString();
        const args = [
          "--headless",
          "--nologo",
          "--nolockcheck",
          "--norestore",
          `-env:UserInstallation=${profileUri}`,
          ...(attempt.extraArgs || []),
          "--convert-to",
          attempt.convertTo,
          "--outdir",
          outputDir,
          inputPath,
        ];

        try {
          await runSofficeOnce(candidate, args, timeoutMs);
          if (await fileExistsAndHasSize(expectedOutputPath)) {
          try {
            await fs.rm(profileRoot, { recursive: true, force: true });
          } catch {
            // Ignore cleanup failures to avoid masking a successful conversion.
          }
          return;
        }
        lastError = new Error("Conversion completed but no output file was produced.");
      } catch (error) {
        lastError = error;
      } finally {
        try {
          await fs.rm(profileRoot, { recursive: true, force: true });
        } catch {
          // Ignore cleanup failures to keep conversion result.
        }
      }
      }
    }
  }

  throw new Error(lastError instanceof Error ? lastError.message : LIBREOFFICE_SETUP_MESSAGE);
}
