import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseHost = supabaseUrl ? new URL(supabaseUrl).hostname : undefined;

const isDev = process.env.NODE_ENV !== "production";

// Content-Security-Policy tuned to this app's real assets: self-hosted fonts and
// scripts, Supabase (REST/Auth/Storage) and optional Google Maps embed.
const csp = [
  "default-src 'self'",
  // Next.js injects small inline bootstrap scripts; 'unsafe-eval' only in dev (React refresh).
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${supabaseHost ? ` https://${supabaseHost}` : ""}`,
  "font-src 'self' data:",
  `connect-src 'self'${supabaseHost ? ` https://${supabaseHost}` : ""}`,
  "frame-src https://www.google.com https://maps.google.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const preview = process.env.NEXT_PUBLIC_STATIC_PREVIEW === "1";

const config: NextConfig = {
  poweredByHeader: false,
  ...(preview ? { basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? "", assetPrefix: process.env.NEXT_PUBLIC_BASE_PATH ?? "" } : {}),
  images: {
    remotePatterns: supabaseHost ? [{ protocol: "https", hostname: supabaseHost }] : [],
    formats: ["image/avif", "image/webp"],
    unoptimized: preview,
  },
  experimental: { serverActions: { bodySizeLimit: "12mb" } },
  async headers() {
    const common = [
      { key: "Content-Security-Policy", value: csp },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
    ];
    return [
      { source: "/:path*", headers: common },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/admin", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/thank-you", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
};

export default config;
