import type { NextConfig } from "next";

function addSecurityHeaders(): Array<{
  key: string;
  value: string;
}> {
  return [
    { key: "X-Frame-Options", value: "SAMEORIGIN" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  ];
}

const nextConfig: NextConfig = {
  // pin root: D:\MiniProject\package-lock.json (luar repo ini) bikin Next infer workspace-root ke folder parent
  // -> `next start` nyari .next di parent (nggak ada) -> semua route 404. Ini permanent fix (disarankan Next sendiri).
  outputFileTracingRoot: __dirname,
  poweredByHeader: false,
  images: {
    // AVIF dulu (maskot.png 351KB -> ±30-50KB), WebP sebagai fallback
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    deviceSizes: [360, 480, 640, 828, 1080, 1280, 1920],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: addSecurityHeaders(),
      },
      {
        // font tidak berganti nama tanpa deploy -> boleh di-cache lama
        source: "/fonts/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/(images|favico)/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }],
      },
    ];
  },
};

export default nextConfig;
