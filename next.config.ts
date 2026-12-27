/**
 * @file Next.js configuration.
 *
 * Cache Components and partial prefetching stay off. They prerender static shells, which
 * cannot carry a per-request Content Security Policy nonce and could put page output in a
 * shared cache.
 *
 * The headers that never change are sent from here, so they reach every response, including
 * static files and the ones the proxy builds itself. The Content Security Policy needs a nonce
 * for each request, so the proxy sets that one.
 */

import type { NextConfig } from "next";

import { NO_STORE } from "./src/lib/auth/http";
import { SECURITY_HEADERS } from "./src/lib/security/headers";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  logging: { serverFunctions: false },
  // The version and the changelog are read from disk when a page is rendered, so they have to be
  // shipped with every route that shows them.
  outputFileTracingIncludes: { "/*": ["./package.json", "./CHANGELOG.md"] },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  /**
   * Adds the security headers everywhere, and `Cache-Control: private, no-store` everywhere
   * except the build's fingerprinted files and optimised images, which must stay cacheable.
   * @returns The header rules.
   */
  headers: async () => [
    { source: "/:path*", headers: [...SECURITY_HEADERS] },
    {
      source: "/((?!_next/static|_next/image).*)",
      headers: [{ key: "Cache-Control", value: NO_STORE }],
    },
  ],
};

export default nextConfig;
