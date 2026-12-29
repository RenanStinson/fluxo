import type { NextConfig } from "next";

import { securityHeaders } from "./lib/security/headers";

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
    serverActions: { bodySizeLimit: "3mb" },
  },
  cacheComponents: true,
  partialPrefetching: true,
  outputFileTracingIncludes: {
    "/*": ["./prisma/certs/supabase-ca.crt"],
  },
  async redirects() {
    return [
      { source: "/configuracoes/beta/FLX-01", destination: "/configuracoes#comentarios", permanent: true },
      { source: "/configuracoes/beta/FLX-02", destination: "/dashboard/compromissos", permanent: true },
    ];
  },
  async headers() {
    return [{
      source: "/:path*",
      headers: securityHeaders({
        supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
        development: process.env.NODE_ENV === "development",
        preview: process.env.VERCEL_ENV === "preview",
      }),
    }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
