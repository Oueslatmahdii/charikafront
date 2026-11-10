import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/**
 * Browser security headers (Phase 14) on every page.
 *
 * CSP: everything is served by this app itself (fonts are self-hosted by
 * next/font, the API is reached through our own /api routes), so the policy is
 * "same origin only". Next.js injects small inline scripts for hydration →
 * 'unsafe-inline' for scripts (a nonce-based policy would make every page
 * dynamic). Dev mode also needs eval + the hot-reload websocket.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // HTTPS only in production (the browser remembers it for a year).
  ...(isDev
    ? []
    : [
        {
          key: "Strict-Transport-Security",
          value: "max-age=31536000; includeSubDomains",
        },
      ]),
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  devIndicators: { position: "bottom-right" },
  partialPrefetching: true,
  poweredByHeader: false, // don't advertise the framework
  output: "standalone", // small self-contained server for the Docker image
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
