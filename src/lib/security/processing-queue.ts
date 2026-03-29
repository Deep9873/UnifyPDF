type QueueTier = "FREE" | "PRO";

type QueueState = {
  runningTotal: number;
  runningFree: number;
  runningPro: number;
  freeQueue: Array<{
    resolve: (release: () => void) => void;
    reject: (error: Error) => void;
    expiresAt: number;
  }>;
  proQueue: Array<{
    resolve: (release: () => void) => void;
    reject: (error: Error) => void;
    expiresAt: number;
  }>;
};

const PROCESSING_QUEUE_STATE_KEY = "__unifypdf_processing_queue_state__";
const DEFAULT_MAX_TOTAL = 1;
const DEFAULT_MAX_PRO = 1;
const DEFAULT_MAX_FREE = 1;
const DEFAULT_QUEUE_TIMEOUT_MS = 240_000;
const DEFAULT_MAX_QUEUE_SIZE = 25;

function asPositiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return Math.floor(parsed);
}

const MAX_TOTAL = asPositiveInt(process.env.PROCESSING_MAX_CONCURRENCY, DEFAULT_MAX_TOTAL);
const MAX_PRO = asPositiveInt(process.env.PROCESSING_PRO_CONCURRENCY, DEFAULT_MAX_PRO);
const MAX_FREE = asPositiveInt(process.env.PROCESSING_FREE_CONCURRENCY, DEFAULT_MAX_FREE);
const QUEUE_TIMEOUT_MS = asPositiveInt(process.env.PROCESSING_QUEUE_TIMEOUT_MS, DEFAULT_QUEUE_TIMEOUT_MS);
const MAX_QUEUE_SIZE = asPositiveInt(process.env.PROCESSING_MAX_QUEUE_SIZE, DEFAULT_MAX_QUEUE_SIZE);

export type ProcessingQueueSnapshot = {
  limits: {
    maxTotal: number;
    maxPro: number;
    maxFree: number;
    maxQueueSize: number;
    queueTimeoutMs: number;
  };
  running: {
    total: number;
    pro: number;
    free: number;
  };
  queued: {
    total: number;
    pro: number;
    free: number;
  };
  utilization: {
    runningPct: number;
    queuePct: number;
  };
  saturated: boolean;
};

function getState(): QueueState {
  const globalWithQueue = globalThis as typeof globalThis & {
    [PROCESSING_QUEUE_STATE_KEY]?: QueueState;
  };
  if (!globalWithQueue[PROCESSING_QUEUE_STATE_KEY]) {
    globalWithQueue[PROCESSING_QUEUE_STATE_KEY] = {
      runningTotal: 0,
      runningFree: 0,
      runningPro: 0,
      freeQueue: [],
      proQueue: [],
    };
  }
  return globalWithQueue[PROCESSING_QUEUE_STATE_KEY]!;
}

function canStart(state: QueueState, tier: QueueTier): boolean {
  if (state.runningTotal >= MAX_TOTAL) return false;
  if (tier === "PRO") return state.runningPro < MAX_PRO;
  return state.runningFree < MAX_FREE;
}

function incrementRunning(state: QueueState, tier: QueueTier): void {
  state.runningTotal += 1;
  if (tier === "PRO") state.runningPro += 1;
  else state.runningFree += 1;
}

function decrementRunning(state: QueueState, tier: QueueTier): void {
  state.runningTotal = Math.max(0, state.runningTotal - 1);
  if (tier === "PRO") state.runningPro = Math.max(0, state.runningPro - 1);
  else state.runningFree = Math.max(0, state.runningFree - 1);
}

function cleanupExpired(state: QueueState): void {
  const now = Date.now();
  const filterQueue = (
    queue: QueueState["freeQueue"] | QueueState["proQueue"]
  ): typeof queue =>
    queue.filter((entry) => {
      if (entry.expiresAt > now) return true;
      entry.reject(new Error("QUEUE_TIMEOUT"));
      return false;
    });

  state.freeQueue = filterQueue(state.freeQueue);
  state.proQueue = filterQueue(state.proQueue);
}

function makeRelease(tier: QueueTier): () => void {
  let released = false;
  return () => {
    if (released) return;
    released = true;
    const state = getState();
    decrementRunning(state, tier);
    drainQueue(state);
  };
}

function drainQueue(state: QueueState): void {
  cleanupExpired(state);

  while (state.runningTotal < MAX_TOTAL) {
    const canRunPro = canStart(state, "PRO");
    const canRunFree = canStart(state, "FREE");
    if (!canRunPro && !canRunFree) return;

    let pickedTier: QueueTier | null = null;
    if (canRunPro && state.proQueue.length > 0) pickedTier = "PRO";
    else if (canRunFree && state.freeQueue.length > 0) pickedTier = "FREE";
    else if (canRunPro && state.freeQueue.length > 0) pickedTier = "FREE";
    else if (canRunFree && state.proQueue.length > 0) pickedTier = "PRO";

    if (!pickedTier) return;

    const queue = pickedTier === "PRO" ? state.proQueue : state.freeQueue;
    const next = queue.shift();
    if (!next) return;

    incrementRunning(state, pickedTier);
    next.resolve(makeRelease(pickedTier));
  }
}

async function acquireSlot(tier: QueueTier, priority: boolean): Promise<() => void> {
  const state = getState();
  cleanupExpired(state);

  if (canStart(state, tier)) {
    incrementRunning(state, tier);
    return makeRelease(tier);
  }

  const queueLength = state.freeQueue.length + state.proQueue.length;
  if (queueLength >= MAX_QUEUE_SIZE) {
    throw new Error("QUEUE_FULL");
  }

  const expiresAt = Date.now() + QUEUE_TIMEOUT_MS;
  return new Promise<() => void>((resolve, reject) => {
    const entry = { resolve, reject, expiresAt };
    if (tier === "PRO") {
      if (priority) state.proQueue.unshift(entry);
      else state.proQueue.push(entry);
    } else {
      state.freeQueue.push(entry);
    }
  });
}

export async function runWithProcessingQueue<T>(
  tier: QueueTier,
  options: { priority?: boolean } | undefined,
  work: () => Promise<T>
): Promise<T> {
  const release = await acquireSlot(tier, Boolean(options?.priority));
  try {
    return await work();
  } finally {
    release();
  }
}

export function getProcessingQueueSnapshot(): ProcessingQueueSnapshot {
  const state = getState();
  const queuedTotal = state.freeQueue.length + state.proQueue.length;
  const runningPct = MAX_TOTAL > 0 ? Math.min(100, Math.round((state.runningTotal / MAX_TOTAL) * 100)) : 0;
  const queuePct = MAX_QUEUE_SIZE > 0 ? Math.min(100, Math.round((queuedTotal / MAX_QUEUE_SIZE) * 100)) : 0;

  return {
    limits: {
      maxTotal: MAX_TOTAL,
      maxPro: MAX_PRO,
      maxFree: MAX_FREE,
      maxQueueSize: MAX_QUEUE_SIZE,
      queueTimeoutMs: QUEUE_TIMEOUT_MS,
    },
    running: {
      total: state.runningTotal,
      pro: state.runningPro,
      free: state.runningFree,
    },
    queued: {
      total: queuedTotal,
      pro: state.proQueue.length,
      free: state.freeQueue.length,
    },
    utilization: {
      runningPct,
      queuePct,
    },
    saturated: state.runningTotal >= MAX_TOTAL || queuedTotal >= MAX_QUEUE_SIZE,
  };
}

export function getQueueRetryAfterSeconds(): number {
  return Math.max(1, Math.ceil(QUEUE_TIMEOUT_MS / 1000));
}
