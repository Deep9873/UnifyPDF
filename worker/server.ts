import http, { type IncomingMessage, type ServerResponse } from "node:http";
import { Readable } from "node:stream";
import { NextRequest, NextResponse } from "next/server.js";
import { getProcessingQueueSnapshot } from "../src/lib/security/processing-queue";
import { logToolFailure } from "../src/lib/server/tool-failure-log";

type RouteModule = {
  GET?: (req: NextRequest) => Promise<Response> | Response;
  POST?: (req: NextRequest) => Promise<Response> | Response;
  PUT?: (req: NextRequest) => Promise<Response> | Response;
  PATCH?: (req: NextRequest) => Promise<Response> | Response;
  DELETE?: (req: NextRequest) => Promise<Response> | Response;
  OPTIONS?: (req: NextRequest) => Promise<Response> | Response;
};

type RouteLoader = () => Promise<{ default?: RouteModule } & RouteModule>;

const PORT = Number(process.env.PORT || process.env.WORKER_PORT || 3000);
const REQUEST_TIMEOUT_MS = Number(process.env.WORKER_REQUEST_TIMEOUT_MS || 15 * 60 * 1000);
const KEEP_ALIVE_TIMEOUT_MS = Number(process.env.WORKER_KEEP_ALIVE_TIMEOUT_MS || 65 * 1000);
const HEADERS_TIMEOUT_MS = Math.max(REQUEST_TIMEOUT_MS + 5000, 70 * 1000);

const routeLoaders: Record<string, RouteLoader> = {
  "/api/process": () => import("../src/app/api/process/route.ts"),
  "/api/files/upload": () => import("../src/app/api/files/upload/route.ts"),
  "/api/tools/compress": () => import("../src/app/api/tools/compress/route.ts"),
  "/api/tools/media-download": () => import("../src/app/api/tools/media-download/route.ts"),
  "/api/convert/word-to-pdf": () => import("../src/app/api/convert/word-to-pdf/route.ts"),
  "/api/convert/excel-to-pdf": () => import("../src/app/api/convert/excel-to-pdf/route.ts"),
  "/api/convert/ppt-to-pdf": () => import("../src/app/api/convert/ppt-to-pdf/route.ts"),
  "/api/convert/pdf-to-word": () => import("../src/app/api/convert/pdf-to-word/route.ts"),
  "/api/convert/pdf-to-powerpoint": () => import("../src/app/api/convert/pdf-to-powerpoint/route.ts"),
  "/api/convert/pdf-to-excel": () => import("../src/app/api/convert/pdf-to-excel/route.ts"),
  "/api/convert/pdf-to-pdfa": () => import("../src/app/api/convert/pdf-to-pdfa/route.ts"),
  "/api/convert/pdf-to-dxf": () => import("../src/app/api/convert/pdf-to-dxf/route.ts"),
  "/api/convert/pdf-to-gcode": () => import("../src/app/api/convert/pdf-to-gcode/route.ts"),
  "/api/convert/pdf-to-hpgl": () => import("../src/app/api/convert/pdf-to-hpgl/route.ts"),
};

function normalizeOrigin(value: string | null | undefined): string | null {
  if (!value) return null;
  return value.trim().replace(/\/+$/, "");
}

function readAllowedOrigins(): string[] {
  const raw = [
    process.env.FRONTEND_ORIGINS,
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.APP_URL,
  ]
    .filter(Boolean)
    .join(",");

  return raw
    .split(",")
    .map((value) => normalizeOrigin(value) || "")
    .filter(Boolean);
}

function applyCorsHeaders(response: Response, origin: string | null) {
  if (!origin) return;
  const allowedOrigins = readAllowedOrigins();
  if (!allowedOrigins.includes(origin)) return;

  response.headers.set("Access-Control-Allow-Origin", origin);
  response.headers.set("Access-Control-Allow-Credentials", "true");
  response.headers.set("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
  response.headers.set(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, X-Requested-With, x-priority-processing"
  );
  response.headers.set(
    "Access-Control-Expose-Headers",
    [
      "Content-Disposition",
      "Content-Type",
      "Content-Length",
      "X-Compression-Reached",
      "X-Compression-Target",
      "X-Compression-Result",
      "X-Processing-Tier",
    ].join(", ")
  );
  response.headers.set("Vary", "Origin");
}

function requestProtocol(req: IncomingMessage): string {
  const forwardedProto = req.headers["x-forwarded-proto"];
  if (typeof forwardedProto === "string" && forwardedProto.trim()) {
    return forwardedProto.split(",")[0].trim();
  }
  return "http";
}

function toHeaders(req: IncomingMessage): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === "undefined") continue;
    if (Array.isArray(value)) {
      headers.set(key, value.join(", "));
    } else {
      headers.set(key, value);
    }
  }
  return headers;
}

function toNextRequest(req: IncomingMessage): NextRequest {
  const protocol = requestProtocol(req);
  const host = req.headers.host || `127.0.0.1:${PORT}`;
  const url = new URL(req.url || "/", `${protocol}://${host}`);
  const method = (req.method || "GET").toUpperCase();
  const headers = toHeaders(req);
  const init: ConstructorParameters<typeof NextRequest>[1] & { duplex?: "half" } = {
    method,
    headers,
  };

  if (method !== "GET" && method !== "HEAD") {
    init.body = Readable.toWeb(req) as ReadableStream;
    init.duplex = "half";
  }

  return new NextRequest(url, init);
}

function writeHeaders(nodeRes: ServerResponse, headers: Headers) {
  headers.forEach((value, key) => {
    nodeRes.setHeader(key, value);
  });
}

async function sendResponse(nodeRes: ServerResponse, response: Response) {
  nodeRes.statusCode = response.status;
  nodeRes.statusMessage = response.statusText;
  writeHeaders(nodeRes, response.headers);

  if (!response.body) {
    nodeRes.end();
    return;
  }

  const body = Readable.fromWeb(response.body as globalThis.ReadableStream);
  body.on("error", (error) => {
    console.error("Worker response stream error:", error);
    if (!nodeRes.headersSent) {
      nodeRes.statusCode = 500;
    }
    nodeRes.end();
  });
  body.pipe(nodeRes);
}

function jsonResponse(payload: unknown, status = 200): Response {
  return NextResponse.json(payload, { status });
}

async function handleRequest(req: IncomingMessage): Promise<Response> {
  const protocol = requestProtocol(req);
  const host = req.headers.host || `127.0.0.1:${PORT}`;
  const url = new URL(req.url || "/", `${protocol}://${host}`);
  const pathname = url.pathname;
  const method = (req.method || "GET").toUpperCase();

  if (pathname === "/healthz" || pathname === "/api/healthz") {
    return jsonResponse({
      ok: true,
      service: "unifypdf-worker",
      queue: getProcessingQueueSnapshot(),
      uptimeSec: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  }

  const loader = routeLoaders[pathname];
  if (!loader) {
    return jsonResponse({ error: "Route not found." }, 404);
  }

  if (method === "OPTIONS") {
    return new NextResponse(null, { status: 204 });
  }

  const mod = await loader();
  const route = mod.default || mod;
  const handler = route[method as keyof RouteModule];

  if (typeof handler !== "function") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  const nextReq = toNextRequest(req);
  return await handler(nextReq);
}

const server = http.createServer(async (req, res) => {
  try {
    const origin = normalizeOrigin(req.headers.origin);
    const response = await handleRequest(req);
    applyCorsHeaders(response, origin);
    await sendResponse(res, response);
  } catch (error) {
    console.error("Worker request error:", error);
    await logToolFailure({
      tool: "worker-request",
      route: req.url || "/unknown",
      errorMessage: error instanceof Error ? error.message : "Internal worker error.",
      metadata: {
        method: req.method || "GET",
      },
      ipAddress:
        (typeof req.headers["x-forwarded-for"] === "string"
          ? req.headers["x-forwarded-for"].split(",")[0]?.trim()
          : null) ||
        (typeof req.headers["x-real-ip"] === "string" ? req.headers["x-real-ip"] : null),
      userAgent: typeof req.headers["user-agent"] === "string" ? req.headers["user-agent"] : null,
    });
    const response = jsonResponse({ error: "Internal worker error." }, 500);
    applyCorsHeaders(response, normalizeOrigin(req.headers.origin));
    await sendResponse(res, response);
  }
});

server.requestTimeout = REQUEST_TIMEOUT_MS;
server.keepAliveTimeout = KEEP_ALIVE_TIMEOUT_MS;
server.headersTimeout = HEADERS_TIMEOUT_MS;

server.on("clientError", (error, socket) => {
  console.error("Worker client error:", error);
  if (socket.writable) {
    socket.end("HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n");
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`UnifyPDF worker listening on port ${PORT}`);
});
