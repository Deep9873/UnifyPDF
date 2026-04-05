import { NextRequest, NextResponse } from "next/server";
import { convertHtmlToPdfWithAdobe, AdobePdfServicesError } from "@/lib/server/adobe-pdf-services";

export const runtime = "nodejs";

const MAX_HTML_BYTES = 2_000_000;

function isAllowedTarget(url: URL): boolean {
  return /^https?:$/i.test(url.protocol);
}

async function fetchRemoteHtml(target: URL): Promise<{ html: string; finalUrl: string }> {
  const response = await fetch(target, {
    redirect: "follow",
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "en-US,en;q=0.9",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`TARGET_HTTP_${response.status}`);
  }

  const contentType = response.headers.get("content-type") || "";
  if (!/html|xml/i.test(contentType)) {
    throw new Error("TARGET_NOT_HTML");
  }

  const html = await response.text();
  if (Buffer.byteLength(html, "utf8") > MAX_HTML_BYTES) {
    throw new Error("TARGET_TOO_LARGE");
  }

  return {
    html,
    finalUrl: response.url || target.toString(),
  };
}

function sanitizeHtmlForPdf(html: string, baseUrl: string): string {
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<noscript\b[^<]*(?:(?!<\/noscript>)<[^<]*)*<\/noscript>/gi, "")
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, "")
    .replace(/<meta[^>]+http-equiv=["']?content-security-policy["']?[^>]*>/gi, "")
    .replace(/<head([^>]*)>/i, `<head$1><base href="${baseUrl.replace(/"/g, "&quot;")}">`);
}

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("application/json")) {
      const body = (await req.json().catch(() => null)) as { url?: string } | null;
      const rawUrl = body?.url?.trim();
      if (!rawUrl) {
        return NextResponse.json({ error: "Provide a website URL." }, { status: 400 });
      }

      let target: URL;
      try {
        target = new URL(rawUrl);
      } catch {
        return NextResponse.json({ error: "Invalid website URL." }, { status: 400 });
      }

      if (!isAllowedTarget(target)) {
        return NextResponse.json({ error: "Only http and https URLs are supported." }, { status: 400 });
      }

      try {
        const pdfBuffer = await convertHtmlToPdfWithAdobe({ url: target.toString() });
        return new NextResponse(pdfBuffer as unknown as BodyInit, {
          status: 200,
          headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": 'attachment; filename="webpage.pdf"',
            "Cache-Control": "no-store",
            "X-Conversion-Provider": "adobe-url",
          },
        });
      } catch (directError) {
        const { html, finalUrl } = await fetchRemoteHtml(target);
        const pdfBuffer = await convertHtmlToPdfWithAdobe({
          html: sanitizeHtmlForPdf(html, finalUrl),
          baseUrl: finalUrl,
        });
        return new NextResponse(pdfBuffer as unknown as BodyInit, {
          status: 200,
          headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": 'attachment; filename="webpage.pdf"',
            "Cache-Control": "no-store",
            "X-Conversion-Provider": "adobe-html",
            "X-Conversion-Fallback": directError instanceof Error ? directError.message : "url-to-html",
          },
        });
      }
    }

    const formData = await req.formData();
    const mode = String(formData.get("mode") || "code").toLowerCase();
    let html = "";

    if (mode === "file") {
      const file = formData.get("file");
      if (!(file instanceof File)) {
        return NextResponse.json({ error: "No HTML file provided." }, { status: 400 });
      }
      html = await file.text();
    } else {
      html = String(formData.get("html") || "");
    }

    if (!html.trim()) {
      return NextResponse.json({ error: "Provide HTML code or upload an HTML file." }, { status: 400 });
    }

    if (Buffer.byteLength(html, "utf8") > MAX_HTML_BYTES) {
      return NextResponse.json({ error: "HTML input is too large to convert." }, { status: 413 });
    }

    const pdfBuffer = await convertHtmlToPdfWithAdobe({ html });
    return new NextResponse(pdfBuffer as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="webpage.pdf"',
        "Cache-Control": "no-store",
        "X-Conversion-Provider": "adobe-html",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "HTML to PDF conversion failed.";
    console.error("HTML to PDF route failed:", message);

    if (error instanceof AdobePdfServicesError) {
      if (error.code === "adobe-timeout") {
        return NextResponse.json({ error: "HTML conversion timed out. Please retry." }, { status: 504 });
      }
      if (error.code === "adobe-rate-limited" || error.code === "adobe-quota-exhausted") {
        return NextResponse.json(
          { error: "The conversion provider is temporarily busy. Please retry shortly." },
          { status: 503 }
        );
      }
      return NextResponse.json(
        { error: "Website conversion is temporarily unavailable. Use Code or File mode." },
        { status: 502 }
      );
    }

    if (message === "TARGET_NOT_HTML") {
      return NextResponse.json(
        { error: "Target website did not return HTML content. Use Code or File mode." },
        { status: 422 }
      );
    }
    if (message === "TARGET_TOO_LARGE") {
      return NextResponse.json(
        { error: "Target website is too large to capture automatically. Use Code or File mode." },
        { status: 413 }
      );
    }
    if (message.startsWith("TARGET_HTTP_")) {
      return NextResponse.json(
        { error: `Target website returned ${message.replace("TARGET_HTTP_", "")}. Use Code or File mode.` },
        { status: 422 }
      );
    }

    return NextResponse.json(
      { error: "Target website blocks discovery. Use Code or File mode." },
      { status: 500 }
    );
  }
}
