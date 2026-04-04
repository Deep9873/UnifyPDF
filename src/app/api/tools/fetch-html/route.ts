import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const MAX_HTML_BYTES = 2_000_000;

function isAllowedTarget(url: URL): boolean {
  return /^https?:$/i.test(url.protocol);
}

export async function POST(req: NextRequest) {
  try {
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
      return NextResponse.json(
        { error: `Target website returned ${response.status}. Use Code or File mode.` },
        { status: 422 }
      );
    }

    const contentType = response.headers.get("content-type") || "";
    if (!/html|xml/i.test(contentType)) {
      return NextResponse.json(
        { error: "Target website did not return HTML content. Use Code or File mode." },
        { status: 422 }
      );
    }

    const html = await response.text();
    if (Buffer.byteLength(html, "utf8") > MAX_HTML_BYTES) {
      return NextResponse.json(
        { error: "Target website is too large to capture automatically. Use Code or File mode." },
        { status: 413 }
      );
    }

    return NextResponse.json({
      html,
      finalUrl: response.url || target.toString(),
    });
  } catch (error) {
    console.error("Fetch HTML route failed:", error);
    return NextResponse.json(
      { error: "Target website blocks discovery. Use Code or File mode." },
      { status: 500 }
    );
  }
}
