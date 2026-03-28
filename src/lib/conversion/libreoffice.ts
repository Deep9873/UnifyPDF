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
const WARM_PROFILE_TIMEOUT_MS = getEnvInt("LIBREOFFICE_WARM_TIMEOUT_MS", 25_000, 5_000, 120_000);
const PROFILE_POOL_SIZE = getEnvInt(
  "LIBREOFFICE_PROFILE_POOL_SIZE",
  Math.max(1, Math.min(2, getEnvInt("PROCESSING_MAX_CONCURRENCY", 1, 1, 4))),
  1,
  4
);
const LIBREOFFICE_PROFILE_POOL_STATE_KEY = "__unifypdf_libreoffice_profile_pool__";

type LibreOfficeProfileEntry = {
  root: string;
  uri: string;
  busy: boolean;
  persistent: boolean;
};

type LibreOfficeProfilePoolState = {
  entries: LibreOfficeProfileEntry[];
  initPromise: Promise<void> | null;
};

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

function getProfilePoolState(): LibreOfficeProfilePoolState {
  const globalWithPool = globalThis as typeof globalThis & {
    [LIBREOFFICE_PROFILE_POOL_STATE_KEY]?: LibreOfficeProfilePoolState;
  };

  if (!globalWithPool[LIBREOFFICE_PROFILE_POOL_STATE_KEY]) {
    globalWithPool[LIBREOFFICE_PROFILE_POOL_STATE_KEY] = {
      entries: [],
      initPromise: null,
    };
  }

  return globalWithPool[LIBREOFFICE_PROFILE_POOL_STATE_KEY]!;
}

async function createProfileEntry(persistent: boolean): Promise<LibreOfficeProfileEntry> {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "unifypdf-lo-profile-"));
  const uri = pathToFileURL(`${root}${path.sep}`).toString();
  return {
    root,
    uri,
    busy: false,
    persistent,
  };
}

async function warmProfile(sofficePath: string, entry: LibreOfficeProfileEntry): Promise<void> {
  await runSofficeOnce(
    sofficePath,
    [
      "--headless",
      "--nologo",
      "--nolockcheck",
      "--norestore",
      "--nodefault",
      "--terminate_after_init",
      `-env:UserInstallation=${entry.uri}`,
    ],
    WARM_PROFILE_TIMEOUT_MS
  ).catch(() => undefined);
}

async function ensureWarmProfilePool(sofficePath: string): Promise<void> {
  const state = getProfilePoolState();
  if (state.entries.length >= PROFILE_POOL_SIZE) return;
  if (state.initPromise) {
    await state.initPromise;
    return;
  }

  state.initPromise = (async () => {
    while (state.entries.length < PROFILE_POOL_SIZE) {
      const entry = await createProfileEntry(true);
      state.entries.push(entry);
      await warmProfile(sofficePath, entry);
    }
  })().finally(() => {
    state.initPromise = null;
  });

  await state.initPromise;
}

function acquireProfileFromPool(): LibreOfficeProfileEntry | null {
  const state = getProfilePoolState();
  const entry = state.entries.find((item) => !item.busy) || null;
  if (entry) {
    entry.busy = true;
  }
  return entry;
}

async function acquireConversionProfile(sofficePath: string): Promise<LibreOfficeProfileEntry> {
  await ensureWarmProfilePool(sofficePath).catch(() => undefined);
  const reusable = acquireProfileFromPool();
  if (reusable) return reusable;

  const ephemeral = await createProfileEntry(false);
  ephemeral.busy = true;
  return ephemeral;
}

async function releaseConversionProfile(entry: LibreOfficeProfileEntry): Promise<void> {
  entry.busy = false;
  if (entry.persistent) return;
  await fs.rm(entry.root, { recursive: true, force: true }).catch(() => undefined);
}

export async function warmLibreOfficeProfiles(): Promise<void> {
  const candidates = getSofficeCandidates();
  const usableCandidate = candidates.find((candidate) => !path.isAbsolute(candidate) || existsSync(candidate));
  if (!usableCandidate) return;
  await ensureWarmProfilePool(usableCandidate);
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
        const profile = await acquireConversionProfile(candidate);
        const args = [
          "--headless",
          "--nologo",
          "--nolockcheck",
          "--norestore",
          `-env:UserInstallation=${profile.uri}`,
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
            return;
          }
          lastError = new Error("Conversion completed but no output file was produced.");
        } catch (error) {
          lastError = error;
        } finally {
          await releaseConversionProfile(profile);
        }
      }
    }
  }

  throw new Error(lastError instanceof Error ? lastError.message : LIBREOFFICE_SETUP_MESSAGE);
}
