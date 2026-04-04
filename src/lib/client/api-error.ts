export async function getApiErrorMessage(
  response: Response,
  fallback: string
): Promise<string> {
  const raw = await response.text().catch(() => "");

  if (!raw) {
    return fallback;
  }

  try {
    const parsed = JSON.parse(raw) as { error?: string; message?: string };
    return parsed.error || parsed.message || fallback;
  } catch {
    return raw.slice(0, 220);
  }
}

export function normalizeClientError(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim()) {
    const message = error.message.trim();
    if (message === "Failed to fetch" || /ERR_EMPTY_RESPONSE/i.test(message)) {
      return "The server connection was interrupted before a response was returned. Please retry in a moment. If this keeps happening, check the admin Errors page.";
    }
    if (/Load failed|NetworkError/i.test(message)) {
      return "The server connection failed before the tool could finish. Please retry in a moment.";
    }
    return message;
  }

  return fallback;
}
