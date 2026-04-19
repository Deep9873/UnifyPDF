import { Readable } from "node:stream";
import JSZip from "jszip";
import {
  ExportPDFJob,
  ExportPDFParams,
  ExportPDFResult,
  ExportPDFTargetFormat,
  HTMLToPDFJob,
  HTMLToPDFResult,
  MimeType,
  PDFServices,
  ServiceApiError,
  ServicePrincipalCredentials,
  ServiceUsageError,
  SDKError,
} from "@adobe/pdfservices-node-sdk";
import {
  finishExternalApiCall,
  getMonthlyProviderUsageByKey,
  startExternalApiCall,
} from "@/lib/server/external-api-usage";
import { getAdobeCredentials as getConfiguredAdobeCredentials } from "@/lib/server/provider-config";

const ADOBE_STATE_KEY = "__unifypdf_adobe_pdf_services_state__";

export type AdobeExportTarget = "docx" | "pptx" | "xlsx";

type AdobeCredential = {
  clientId: string;
  clientSecret: string;
  keyLabel: string;
};

type AdobeState = {
  nextCredentialIndex: number;
};

export class AdobePdfServicesError extends Error {
  code:
    | "adobe-disabled"
    | "adobe-misconfigured"
    | "adobe-auth-failed"
    | "adobe-rate-limited"
    | "adobe-quota-exhausted"
    | "adobe-timeout"
    | "adobe-empty-output"
    | "adobe-request-failed";

  constructor(code: AdobePdfServicesError["code"], message: string) {
    super(message);
    this.name = "AdobePdfServicesError";
    this.code = code;
  }
}

function getState(): AdobeState {
  const globalWithState = globalThis as typeof globalThis & {
    [ADOBE_STATE_KEY]?: AdobeState;
  };

  if (!globalWithState[ADOBE_STATE_KEY]) {
    globalWithState[ADOBE_STATE_KEY] = {
      nextCredentialIndex: 0,
    };
  }

  return globalWithState[ADOBE_STATE_KEY]!;
}

function isEnabled(): boolean {
  return (process.env.ADOBE_PDF_SERVICES_ENABLED || "").trim().toLowerCase() === "true";
}

function getTimeoutMs(): number {
  const raw = Number(process.env.ADOBE_PDF_SERVICES_TIMEOUT_MS || 120_000);
  if (!Number.isFinite(raw)) return 120_000;
  return Math.max(20_000, Math.min(600_000, Math.floor(raw)));
}

function getCredentials(): AdobeCredential[] {
  return getConfiguredAdobeCredentials().map((item) => ({
    clientId: item.clientId,
    clientSecret: item.clientSecret,
    keyLabel: item.keyLabel,
  }));
}

function mapTarget(target: AdobeExportTarget): ExportPDFTargetFormat {
  switch (target) {
    case "docx":
      return ExportPDFTargetFormat.DOCX;
    case "pptx":
      return ExportPDFTargetFormat.PPTX;
    case "xlsx":
      return ExportPDFTargetFormat.XLSX;
    default:
      return ExportPDFTargetFormat.DOCX;
  }
}

function classifyAdobeError(error: unknown): AdobePdfServicesError {
  const message =
    error instanceof Error ? error.message : typeof error === "string" ? error : "adobe-request-failed";
  const lowered = message.toLowerCase();

  if (
    error instanceof SDKError &&
    (lowered.includes("credential") || lowered.includes("client") || lowered.includes("secret"))
  ) {
    return new AdobePdfServicesError("adobe-auth-failed", message);
  }

  if (
    lowered.includes("401") ||
    lowered.includes("403") ||
    lowered.includes("unauthorized") ||
    lowered.includes("forbidden") ||
    lowered.includes("authentication")
  ) {
    return new AdobePdfServicesError("adobe-auth-failed", message);
  }

  if (
    lowered.includes("429") ||
    lowered.includes("rate limit") ||
    lowered.includes("too many requests")
  ) {
    return new AdobePdfServicesError("adobe-rate-limited", message);
  }

  if (
    error instanceof ServiceUsageError ||
    lowered.includes("quota") ||
    lowered.includes("usage") ||
    lowered.includes("monthly") ||
    lowered.includes("exceeded")
  ) {
    return new AdobePdfServicesError("adobe-quota-exhausted", message);
  }

  if (lowered.includes("timeout") || lowered.includes("timed out")) {
    return new AdobePdfServicesError("adobe-timeout", message);
  }

  if (error instanceof ServiceApiError || error instanceof SDKError) {
    return new AdobePdfServicesError("adobe-request-failed", message);
  }

  return new AdobePdfServicesError("adobe-request-failed", message);
}

async function withTimeout<T>(operation: Promise<T>): Promise<T> {
  const timeoutMs = getTimeoutMs();
  let timer: NodeJS.Timeout | null = null;

  try {
    return await Promise.race([
      operation,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => {
          reject(new AdobePdfServicesError("adobe-timeout", "adobe-timeout"));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function streamToBuffer(stream: NodeJS.ReadableStream): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of stream as AsyncIterable<Buffer | string>) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

async function buildHtmlArchive(html: string, baseUrl?: string): Promise<Buffer> {
  const zip = new JSZip();
  const headBaseTag = baseUrl ? `<base href="${baseUrl.replace(/"/g, "&quot;")}">` : "";
  const normalizedHtml = /<html[\s>]/i.test(html)
    ? html.replace(/<head([^>]*)>/i, `<head$1>${headBaseTag}`)
    : `<!doctype html><html><head><meta charset="utf-8">${headBaseTag}</head><body>${html}</body></html>`;
  zip.file("index.html", normalizedHtml);
  return zip.generateAsync({ type: "nodebuffer" });
}

async function exportPdfWithCredential(
  credential: AdobeCredential,
  target: AdobeExportTarget,
  pdfBuffer: Buffer
): Promise<Buffer> {
  const operation = `pdf-to-${target}`;
  const callId = await startExternalApiCall({
    provider: "adobe",
    keyLabel: credential.keyLabel,
    operation,
  });
  const credentials = new ServicePrincipalCredentials(credential);
  const pdfServices = new PDFServices({ credentials });
  try {
    const inputAsset = await pdfServices.upload({
      readStream: Readable.from(pdfBuffer),
      mimeType: MimeType.PDF,
    });

    const params = new ExportPDFParams({
      targetFormat: mapTarget(target),
    });

    const job = new ExportPDFJob({ inputAsset, params });
    const pollingURL = await pdfServices.submit({ job });
    const result = await pdfServices.getJobResult({
      pollingURL,
      resultType: ExportPDFResult,
    });
    const asset = result.result?.asset;
    if (!asset) {
      throw new AdobePdfServicesError("adobe-empty-output", "adobe-empty-output");
    }
    const streamAsset = await pdfServices.getContent({ asset });
    const output = await streamToBuffer(streamAsset.readStream);

    if (!output.byteLength) {
      throw new AdobePdfServicesError("adobe-empty-output", "adobe-empty-output");
    }

    await finishExternalApiCall({
      callId,
      provider: "adobe",
      keyLabel: credential.keyLabel,
      operation,
      success: true,
    });

    return output;
  } catch (error) {
    const failure = error instanceof AdobePdfServicesError ? error : classifyAdobeError(error);
    await finishExternalApiCall({
      callId,
      provider: "adobe",
      keyLabel: credential.keyLabel,
      operation,
      success: false,
      errorCode: failure.code,
    });
    throw failure;
  }
}

async function htmlToPdfWithCredential(
  credential: AdobeCredential,
  params: { url?: string; html?: string; baseUrl?: string }
): Promise<Buffer> {
  const operation = params.url ? "html-url-to-pdf" : "html-markup-to-pdf";
  const callId = await startExternalApiCall({
    provider: "adobe",
    keyLabel: credential.keyLabel,
    operation,
  });
  const credentials = new ServicePrincipalCredentials(credential);
  const pdfServices = new PDFServices({ credentials });
  try {
    let job: HTMLToPDFJob;
    if (params.url) {
      job = new HTMLToPDFJob({ inputURL: params.url });
    } else {
      const archiveBuffer = await buildHtmlArchive(params.html || "", params.baseUrl);
      const inputAsset = await pdfServices.upload({
        readStream: Readable.from(archiveBuffer),
        mimeType: MimeType.ZIP,
      });
      job = new HTMLToPDFJob({ inputAsset });
    }

    const pollingURL = await pdfServices.submit({ job });
    const result = await pdfServices.getJobResult({
      pollingURL,
      resultType: HTMLToPDFResult,
    });
    const asset = result.result?.asset;
    if (!asset) {
      throw new AdobePdfServicesError("adobe-empty-output", "adobe-empty-output");
    }
    const streamAsset = await pdfServices.getContent({ asset });
    const output = await streamToBuffer(streamAsset.readStream);

    if (!output.byteLength) {
      throw new AdobePdfServicesError("adobe-empty-output", "adobe-empty-output");
    }

    await finishExternalApiCall({
      callId,
      provider: "adobe",
      keyLabel: credential.keyLabel,
      operation,
      success: true,
    });

    return output;
  } catch (error) {
    const failure = error instanceof AdobePdfServicesError ? error : classifyAdobeError(error);
    await finishExternalApiCall({
      callId,
      provider: "adobe",
      keyLabel: credential.keyLabel,
      operation,
      success: false,
      errorCode: failure.code,
    });
    throw failure;
  }
}

async function tryCredentialRotation<T>(
  runner: (credential: AdobeCredential) => Promise<T>
): Promise<T> {
  if (!isEnabled()) {
    throw new AdobePdfServicesError("adobe-disabled", "adobe-disabled");
  }

  const credentials = getCredentials();
  if (!credentials.length) {
    throw new AdobePdfServicesError("adobe-misconfigured", "adobe-misconfigured");
  }

  const configuredCredentials = getConfiguredAdobeCredentials();
  const usageByKey = await getMonthlyProviderUsageByKey(
    "adobe",
    credentials.map((credential) => credential.keyLabel)
  );
  const availableCredentials = credentials
    .map((credential) => {
      const configured = configuredCredentials.find(
        (item) => item.keyLabel === credential.keyLabel
      );
      const monthlyLimit = configured?.monthlyLimit ?? null;
      const usedThisMonth = usageByKey.get(credential.keyLabel) || 0;
      const remainingThisMonth =
        monthlyLimit === null ? Number.POSITIVE_INFINITY : monthlyLimit - usedThisMonth;

      return {
        ...credential,
        usedThisMonth,
        remainingThisMonth,
      };
    })
    .filter((credential) => credential.remainingThisMonth > 0)
    .sort((a, b) => {
      if (a.usedThisMonth !== b.usedThisMonth) {
        return a.usedThisMonth - b.usedThisMonth;
      }
      return a.keyLabel.localeCompare(b.keyLabel);
    });

  if (!availableCredentials.length) {
    throw new AdobePdfServicesError("adobe-quota-exhausted", "adobe-quota-exhausted");
  }

  const state = getState();
  const startIndex = state.nextCredentialIndex % availableCredentials.length;
  let lastError: AdobePdfServicesError | null = null;

  for (let offset = 0; offset < availableCredentials.length; offset += 1) {
    const index = (startIndex + offset) % availableCredentials.length;
    const credential = availableCredentials[index];

    try {
      const result = await withTimeout(runner(credential));
      state.nextCredentialIndex = (index + 1) % availableCredentials.length;
      return result;
    } catch (error) {
      lastError =
        error instanceof AdobePdfServicesError ? error : classifyAdobeError(error);

      if (
        lastError.code !== "adobe-rate-limited" &&
        lastError.code !== "adobe-quota-exhausted" &&
        lastError.code !== "adobe-auth-failed"
      ) {
        break;
      }
    }
  }

  throw (
    lastError ||
    new AdobePdfServicesError("adobe-request-failed", "adobe-request-failed")
  );
}

export async function exportPdfWithAdobe(
  target: AdobeExportTarget,
  pdfBuffer: Buffer
): Promise<Buffer> {
  return tryCredentialRotation((credential) =>
    exportPdfWithCredential(credential, target, pdfBuffer)
  );
}

export async function convertHtmlToPdfWithAdobe(params: {
  url?: string;
  html?: string;
  baseUrl?: string;
}): Promise<Buffer> {
  return tryCredentialRotation((credential) =>
    htmlToPdfWithCredential(credential, params)
  );
}
