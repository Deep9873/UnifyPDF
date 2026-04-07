import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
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

      // More aggressive aliasing to prevent Webpack from even looking for these modules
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
