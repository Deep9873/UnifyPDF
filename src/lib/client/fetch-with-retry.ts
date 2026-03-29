type FetchRetryOptions = {
  retries?: number;
  retryDelayMs?: number;
};

const TRANSIENT_STATUS_CODES = new Set([408, 429, 502, 503, 504]);

function shouldRetry(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const message = error.message.toLowerCase();
  return (
    message.includes("failed to fetch") ||
    message.includes("networkerror") ||
    message.includes("network request failed") ||
    message.includes("load failed")
  );
}

export async function fetchWithRetry(
  input: RequestInfo | URL,
  init?: RequestInit,
  options?: FetchRetryOptions
): Promise<Response> {
  const retries = Math.max(0, options?.retries ?? 1);
  const retryDelayMs = Math.max(200, options?.retryDelayMs ?? 900);

  let attempt = 0;
  let lastError: unknown = null;

  while (attempt <= retries) {
    try {
      const response = await fetch(input, init);
      if (!TRANSIENT_STATUS_CODES.has(response.status) || attempt >= retries) {
        return response;
      }
    } catch (error) {
      lastError = error;
      if (attempt >= retries || !shouldRetry(error)) {
        throw error;
      }
    }

    await new Promise((resolve) => window.setTimeout(resolve, retryDelayMs));
    attempt += 1;
  }

  throw lastError instanceof Error ? lastError : new Error("Request failed.");
}
