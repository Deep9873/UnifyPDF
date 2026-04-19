import {
  finishExternalApiCall,
  getMonthlyProviderUsageByKey,
  startExternalApiCall,
} from "@/lib/server/external-api-usage";
import { getCloudmersiveApiKeys } from "@/lib/server/provider-config";

const CLOUDMERSIVE_BASE_URL = "https://api.cloudmersive.com";
const CLOUDMERSIVE_STATE_KEY = "__unifypdf_cloudmersive_state__";

export const CLOUDMERSIVE_MAX_PDF_BYTES = Math.floor(3.5 * 1024 * 1024);

export type CloudmersiveTarget = "docx" | "pptx" | "xlsx";

type CloudmersiveState = {
  queue: Promise<void>;
  nextAllowedAt: number;
  nextKeyIndex: number;
};

export class CloudmersiveError extends Error {
  code:
    | "cloudmersive-disabled"
    | "cloudmersive-misconfigured"
    | "cloudmersive-rate-limited"
    | "cloudmersive-quota-exhausted"
    | "cloudmersive-auth-failed"
    | "cloudmersive-file-too-large"
    | "cloudmersive-timeout"
    | "cloudmersive-empty-output"
    | "cloudmersive-request-failed";
  status?: number;

  constructor(
    code: CloudmersiveError["code"],
    message: string,
    options?: { status?: number }
  ) {
    super(message);
    this.name = "CloudmersiveError";
    this.code = code;
    this.status = options?.status;
  }
}

function getState(): CloudmersiveState {
  const globalWithState = globalThis as typeof globalThis & {
    [CLOUDMERSIVE_STATE_KEY]?: CloudmersiveState;
  };

  if (!globalWithState[CLOUDMERSIVE_STATE_KEY]) {
    globalWithState[CLOUDMERSIVE_STATE_KEY] = {
      queue: Promise.resolve(),
      nextAllowedAt: 0,
      nextKeyIndex: 0,
    };
  }

  return globalWithState[CLOUDMERSIVE_STATE_KEY]!;
}

function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

function isEnabled(): boolean {
  return (process.env.CLOUDMERSIVE_ENABLED || "").trim().toLowerCase() === "true";
}

function getTimeoutMs(): number {
  const raw = Number(process.env.CLOUDMERSIVE_TIMEOUT_MS || 120_000);
  if (!Number.isFinite(raw)) return 120_000;
  return Math.max(15_000, Math.min(300_000, Math.floor(raw)));
}

async function getApiKeysForAttempt() {
  const configuredKeys = getCloudmersiveApiKeys();
  const usageByKey = await getMonthlyProviderUsageByKey(
    "cloudmersive",
    configuredKeys.map((item) => item.keyLabel)
  );

  return configuredKeys
    .map((item) => {
      const usedThisMonth = usageByKey.get(item.keyLabel) || 0;
      const remainingThisMonth =
        item.monthlyLimit === null ? Number.POSITIVE_INFINITY : item.monthlyLimit - usedThisMonth;

      return {
        ...item,
        usedThisMonth,
        remainingThisMonth,
      };
    })
    .filter((item) => item.remainingThisMonth > 0)
    .sort((a, b) => {
      if (a.usedThisMonth !== b.usedThisMonth) {
        return a.usedThisMonth - b.usedThisMonth;
      }
      return a.keyLabel.localeCompare(b.keyLabel);
    });
}

function getEndpoint(target: CloudmersiveTarget): string {
  if (target === "docx") {
    return `${CLOUDMERSIVE_BASE_URL}/convert/pdf/to/docx`;
  }
  if (target === "xlsx") {
    return `${CLOUDMERSIVE_BASE_URL}/convert/pdf/to/xlsx`;
  }
  return `${CLOUDMERSIVE_BASE_URL}/convert/pdf/to/pptx`;
}

async function withGlobalRateLimit<T>(fn: () => Promise<T>): Promise<T> {
  const state = getState();

  const run = async () => {
    const waitMs = Math.max(0, state.nextAllowedAt - Date.now());
    if (waitMs > 0) {
      await sleep(waitMs);
    }
    state.nextAllowedAt = Date.now() + 1000;
    return fn();
  };

  const result = state.queue.then(run, run);
  state.queue = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

function classifyFailure(status: number, bodyText: string): CloudmersiveError {
  const lowered = bodyText.toLowerCase();

  if (status === 401 || status === 403) {
    return new CloudmersiveError(
      "cloudmersive-auth-failed",
      "cloudmersive-auth-failed",
      { status }
    );
  }

  if (status === 429) {
    if (
      lowered.includes("month") ||
      lowered.includes("quota") ||
      lowered.includes("limit") ||
      lowered.includes("exceeded")
    ) {
      return new CloudmersiveError(
        "cloudmersive-quota-exhausted",
        "cloudmersive-quota-exhausted",
        { status }
      );
    }
    return new CloudmersiveError(
      "cloudmersive-rate-limited",
      "cloudmersive-rate-limited",
      { status }
    );
  }

  if (
    lowered.includes("quota") ||
    lowered.includes("month") ||
    lowered.includes("rate limit") ||
    lowered.includes("exceeded")
  ) {
    return new CloudmersiveError(
      "cloudmersive-quota-exhausted",
      "cloudmersive-quota-exhausted",
      { status }
    );
  }

  return new CloudmersiveError(
    "cloudmersive-request-failed",
    bodyText || `cloudmersive-request-failed:${status}`,
    { status }
  );
}

async function tryKey(
  apiKey: string,
  target: CloudmersiveTarget,
  pdfBuffer: Buffer,
  filename: string
): Promise<Buffer> {
  const keyLabel = `cm-${apiKey.slice(-6)}`;
  const operation = `pdf-to-${target}`;
  const formData = new FormData();
  const pdfBytes = new Uint8Array(pdfBuffer);
  formData.append("inputFile", new Blob([pdfBytes], { type: "application/pdf" }), filename);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), getTimeoutMs());
  const callId = await startExternalApiCall({
    provider: "cloudmersive",
    keyLabel,
    operation,
  });

  try {
    const response = await withGlobalRateLimit(() =>
      fetch(getEndpoint(target), {
        method: "POST",
        headers: {
          Apikey: apiKey,
          Accept: "application/octet-stream",
        },
        body: formData,
        signal: controller.signal,
      })
    );

    if (!response.ok) {
      const bodyText = await response.text().catch(() => "");
      const failure = classifyFailure(response.status, bodyText);
      await finishExternalApiCall({
        callId,
        provider: "cloudmersive",
        keyLabel,
        operation,
        success: false,
        errorCode: failure.code,
      });
      throw failure;
    }

    const output = Buffer.from(await response.arrayBuffer());
    if (output.byteLength === 0) {
      const failure = new CloudmersiveError(
        "cloudmersive-empty-output",
        "cloudmersive-empty-output",
        { status: response.status }
      );
      await finishExternalApiCall({
        callId,
        provider: "cloudmersive",
        keyLabel,
        operation,
        success: false,
        errorCode: failure.code,
      });
      throw failure;
    }

    await finishExternalApiCall({
      callId,
      provider: "cloudmersive",
      keyLabel,
      operation,
      success: true,
    });

    return output;
  } catch (error) {
    if (error instanceof CloudmersiveError) throw error;
    if ((error as Error)?.name === "AbortError") {
      const failure = new CloudmersiveError("cloudmersive-timeout", "cloudmersive-timeout");
      await finishExternalApiCall({
        callId,
        provider: "cloudmersive",
        keyLabel,
        operation,
        success: false,
        errorCode: failure.code,
      });
      throw failure;
    }
    const failure = new CloudmersiveError(
      "cloudmersive-request-failed",
      error instanceof Error ? error.message : "cloudmersive-request-failed"
    );
    await finishExternalApiCall({
      callId,
      provider: "cloudmersive",
      keyLabel,
      operation,
      success: false,
      errorCode: failure.code,
    });
    throw failure;
  } finally {
    clearTimeout(timeout);
  }
}

export async function convertPdfWithCloudmersive(
  target: CloudmersiveTarget,
  pdfBuffer: Buffer,
  filename: string
): Promise<Buffer> {
  if (!isEnabled()) {
    throw new CloudmersiveError("cloudmersive-disabled", "cloudmersive-disabled");
  }

  const keys = await getApiKeysForAttempt();
  if (!keys.length) {
    throw new CloudmersiveError(
      getCloudmersiveApiKeys().length
        ? "cloudmersive-quota-exhausted"
        : "cloudmersive-misconfigured",
      getCloudmersiveApiKeys().length
        ? "cloudmersive-quota-exhausted"
        : "cloudmersive-misconfigured"
    );
  }

  if (pdfBuffer.byteLength > CLOUDMERSIVE_MAX_PDF_BYTES) {
    throw new CloudmersiveError(
      "cloudmersive-file-too-large",
      "cloudmersive-file-too-large"
    );
  }

  const state = getState();
  const startIndex = state.nextKeyIndex % keys.length;
  let lastError: CloudmersiveError | null = null;

  for (let offset = 0; offset < keys.length; offset += 1) {
    const keyIndex = (startIndex + offset) % keys.length;
    const apiKey = keys[keyIndex].value;

    try {
      const result = await tryKey(apiKey, target, pdfBuffer, filename);
      state.nextKeyIndex = (keyIndex + 1) % keys.length;
      return result;
    } catch (error) {
      lastError =
        error instanceof CloudmersiveError
          ? error
          : new CloudmersiveError(
              "cloudmersive-request-failed",
              error instanceof Error ? error.message : "cloudmersive-request-failed"
            );

      if (
        lastError.code !== "cloudmersive-rate-limited" &&
        lastError.code !== "cloudmersive-quota-exhausted" &&
        lastError.code !== "cloudmersive-auth-failed"
      ) {
        break;
      }
    }
  }

  throw (
    lastError ||
    new CloudmersiveError("cloudmersive-request-failed", "cloudmersive-request-failed")
  );
}
