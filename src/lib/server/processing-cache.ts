import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { getEnvInt } from "@/lib/server/runtime-env";

const CACHE_ROOT =
  process.env.PROCESSING_CACHE_DIR?.trim() ||
  path.join(os.tmpdir(), "unifypdf-processing-cache");
const CACHE_TTL_MS = getEnvInt(
  "PROCESSING_CACHE_TTL_MS",
  7 * 24 * 60 * 60 * 1000,
  60_000,
  30 * 24 * 60 * 60 * 1000
);
const CACHE_MAX_FILE_BYTES = getEnvInt(
  "PROCESSING_CACHE_MAX_FILE_BYTES",
  64 * 1024 * 1024,
  256 * 1024,
  512 * 1024 * 1024
);
const CACHE_PRUNE_INTERVAL_MS = getEnvInt(
  "PROCESSING_CACHE_PRUNE_INTERVAL_MS",
  15 * 60 * 1000,
  60_000,
  24 * 60 * 60 * 1000
);

const PROCESSING_CACHE_STATE_KEY = "__unifypdf_processing_cache_state__";

type CacheState = {
  lastPruneAt: number;
  prunePromise: Promise<void> | null;
};

function getCacheState(): CacheState {
  const globalWithCache = globalThis as typeof globalThis & {
    [PROCESSING_CACHE_STATE_KEY]?: CacheState;
  };

  if (!globalWithCache[PROCESSING_CACHE_STATE_KEY]) {
    globalWithCache[PROCESSING_CACHE_STATE_KEY] = {
      lastPruneAt: 0,
      prunePromise: null,
    };
  }

  return globalWithCache[PROCESSING_CACHE_STATE_KEY]!;
}

function getCachePath(cacheKey: string): string {
  return path.join(CACHE_ROOT, cacheKey.slice(0, 2), `${cacheKey}.bin`);
}

async function ensureCacheParent(filepath: string): Promise<void> {
  await fs.mkdir(path.dirname(filepath), { recursive: true });
}

async function removeFileIfPresent(filepath: string): Promise<void> {
  await fs.rm(filepath, { force: true }).catch(() => undefined);
}

async function pruneDirectory(root: string, cutoffMs: number): Promise<void> {
  const entries = await fs.readdir(root, { withFileTypes: true }).catch(() => []);

  for (const entry of entries) {
    const entryPath = path.join(root, entry.name);
    if (entry.isDirectory()) {
      await pruneDirectory(entryPath, cutoffMs);
      const remaining = await fs.readdir(entryPath).catch(() => []);
      if (remaining.length === 0) {
        await fs.rmdir(entryPath).catch(() => undefined);
      }
      continue;
    }

    if (!entry.isFile()) continue;
    const stat = await fs.stat(entryPath).catch(() => null);
    if (!stat) continue;
    if (Date.now() - stat.mtimeMs > cutoffMs) {
      await removeFileIfPresent(entryPath);
    }
  }
}

function scheduleCachePrune(): void {
  const state = getCacheState();
  const now = Date.now();
  if (state.prunePromise || now - state.lastPruneAt < CACHE_PRUNE_INTERVAL_MS) {
    return;
  }

  state.lastPruneAt = now;
  state.prunePromise = pruneDirectory(CACHE_ROOT, CACHE_TTL_MS)
    .catch(() => undefined)
    .finally(() => {
      state.prunePromise = null;
    });
}

function appendHashPart(hash: crypto.Hash, part: string | number | boolean | Buffer | Uint8Array): void {
  if (typeof part === "string") {
    hash.update("s:");
    hash.update(part);
    hash.update("\n");
    return;
  }

  if (typeof part === "number" || typeof part === "boolean") {
    hash.update("p:");
    hash.update(String(part));
    hash.update("\n");
    return;
  }

  const buffer = Buffer.isBuffer(part) ? part : Buffer.from(part);
  hash.update("b:");
  hash.update(String(buffer.byteLength));
  hash.update(":");
  hash.update(buffer);
  hash.update("\n");
}

export function buildProcessingCacheKey(
  ...parts: Array<string | number | boolean | Buffer | Uint8Array>
): string {
  const hash = crypto.createHash("sha256");
  for (const part of parts) {
    appendHashPart(hash, part);
  }
  return hash.digest("hex");
}

export async function readProcessingCache(cacheKey: string): Promise<Buffer | null> {
  scheduleCachePrune();
  const filepath = getCachePath(cacheKey);
  const stat = await fs.stat(filepath).catch(() => null);
  if (!stat || !stat.isFile()) return null;

  if (Date.now() - stat.mtimeMs > CACHE_TTL_MS) {
    await removeFileIfPresent(filepath);
    return null;
  }

  return fs.readFile(filepath).catch(() => null);
}

export async function writeProcessingCache(cacheKey: string, buffer: Buffer): Promise<void> {
  scheduleCachePrune();
  if (buffer.byteLength <= 0 || buffer.byteLength > CACHE_MAX_FILE_BYTES) {
    return;
  }

  const filepath = getCachePath(cacheKey);
  const tempPath = `${filepath}.${process.pid}.${Date.now()}.tmp`;
  await ensureCacheParent(filepath);
  await fs.writeFile(tempPath, buffer);
  await fs.rename(tempPath, filepath).catch(async () => {
    await removeFileIfPresent(tempPath);
  });
}
