import { NextResponse } from "next/server";
import { getQueueRetryAfterSeconds } from "@/lib/security/processing-queue";

export function queueBusyResponse(message?: string): NextResponse {
  const retryAfter = getQueueRetryAfterSeconds();
  return NextResponse.json(
    {
      error: message || "Server is busy right now. Please retry in a few moments.",
      code: "QUEUE_BUSY",
    },
    {
      status: 503,
      headers: {
        "Retry-After": String(retryAfter),
      },
    }
  );
}

