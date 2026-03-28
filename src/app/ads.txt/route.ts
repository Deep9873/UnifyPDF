import { NextResponse } from "next/server";

export async function GET() {
  const publisherId = (process.env.ADSENSE_PUBLISHER_ID || "").replace(/^pub-/, "").trim();

  if (!publisherId) {
    return new NextResponse("AdSense publisher ID is not configured.", {
      status: 404,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=300, s-maxage=300",
      },
    });
  }

  return new NextResponse(`google.com, pub-${publisherId}, DIRECT, f08c47fec0942fa0`, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
