import type { NextConfig } from "next";
import { CANONICAL_TOOL_ROUTES } from "./src/lib/tool-registry";

const nextConfig: NextConfig = {
  reactCompiler: true,
  turbopack: {},
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "unifypdf.click" }],
        destination: "https://www.unifypdf.click/:path*",
        permanent: true,
      },
      ...CANONICAL_TOOL_ROUTES.map((route) => ({
        source: route.legacyPath,
        destination: `/${route.canonicalSlug}`,
        permanent: true,
      })),
      ...CANONICAL_TOOL_ROUTES.flatMap((route) =>
        (route.aliases || []).map((alias) => ({
          source: `/${alias}`,
          destination: `/${route.canonicalSlug}`,
          permanent: true,
        }))
      ),
      {
        source: "/best-alternative-to-ilovepdf",
        destination: "/ilovepdf-vs-smallpdf-vs-unifypdf",
        permanent: true,
      },
      {
        source: "/smallpdf-vs-unifypdf",
        destination: "/ilovepdf-vs-smallpdf-vs-unifypdf",
        permanent: true,
      },
      {
        source: "/how-to-merge-pdf-online-free",
        destination: "/blog/how-to-merge-pdf",
        permanent: true,
      },
      {
        source: "/compress-pdf-without-losing-quality",
        destination: "/blog/how-to-compress-pdf",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/sitemap.xml",
        headers: [
          { key: "Content-Type", value: "application/xml; charset=utf-8" },
          { key: "Cache-Control", value: "public, max-age=86400" },
        ],
      },
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdnjs.cloudflare.com https://pagead2.googlesyndication.com https://www.googletagmanager.com https://www.google.com https://www.gstatic.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: blob: https:; font-src 'self' https://fonts.gstatic.com data:; connect-src 'self' https: wss:; worker-src 'self' blob: https://cdnjs.cloudflare.com; frame-src 'self' https://www.google.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'; upgrade-insecure-requests",
          },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains; preload",
          },
        ],
      },
    ];
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        canvas: false,
        fs: false,
        path: false,
        "node-fetch": false,
        util: false,
      };
      config.resolve.alias = {
        ...config.resolve.alias,
        "node-fetch": false,
        fs: false,
        path: false,
        util: false,
        "tesseract.js": "tesseract.js/dist/tesseract.min.js",
      };
    }
    return config;
  },
};

export default nextConfig;
