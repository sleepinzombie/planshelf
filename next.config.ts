import type { NextConfig } from "next";

// Cache Components and partial prefetching stay off. They prerender static shells, which
// cannot carry a per-request CSP nonce and could put page output in a shared cache.
const nextConfig: NextConfig = {
  poweredByHeader: false,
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
