import { CLOUDMERSIVE_MAX_PDF_BYTES } from "@/lib/server/cloudmersive";

export type PdfExportProvider = "cloudmersive" | "adobe";

function isCloudmersiveEnabled(): boolean {
  return (process.env.CLOUDMERSIVE_ENABLED || "").trim().toLowerCase() === "true";
}

function isAdobeEnabled(): boolean {
  return (process.env.ADOBE_PDF_SERVICES_ENABLED || "").trim().toLowerCase() === "true";
}

export function getPdfExportProviderOrder(
  pdfBuffer: Buffer
): PdfExportProvider[] {
  const order: PdfExportProvider[] = [];
  const fitsCloudmersive = pdfBuffer.byteLength <= CLOUDMERSIVE_MAX_PDF_BYTES;

  if (isCloudmersiveEnabled() && fitsCloudmersive) {
    order.push("cloudmersive");
  }

  if (isAdobeEnabled() && !order.includes("adobe")) {
    order.push("adobe");
  }

  return order;
}
