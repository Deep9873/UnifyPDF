import { ImageResponse } from "next/og";
import { SITE_URL } from "@/lib/seo/config";

export const runtime = "edge";
export const alt = "UnifyPDF";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

type Props = {
  params: Promise<{ slug: string[] }>;
};

export async function GET(_: Request, { params }: Props) {
  const { slug } = await params;
  const joined = slug.join(" ");
  const label = joined.replace(/[-_/]/g, " ").trim() || "UnifyPDF";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px",
          background: "linear-gradient(135deg, #432371 0%, #6a4f95 45%, #faae7b 100%)",
          color: "white",
          fontFamily: "Inter, Arial, sans-serif",
        }}
      >
        <div style={{ fontSize: 34, opacity: 0.92 }}>UnifyPDF</div>
        <div style={{ fontSize: 64, lineHeight: 1.1, fontWeight: 800, maxWidth: "88%" }}>
          {label.toUpperCase()}
        </div>
        <div style={{ fontSize: 24, opacity: 0.92 }}>{SITE_URL.replace(/^https?:\/\//, "")}</div>
      </div>
    ),
    { ...size }
  );
}

