/**
 * @file Next.js configuration.
 *
 * Cache Components and partial prefetching stay off. They prerender static shells, which
 * cannot carry a per-request Content Security Policy nonce and could put page output in a
 * shared cache.
 */

import type { NextConfig } from "next";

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
