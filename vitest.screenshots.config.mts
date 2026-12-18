/**
 * @file Vitest configuration for the script that renders the README's screenshots. It is kept apart
 * from the test configuration so the screenshots are not part of `bun run test`. It uses the same
 * `@/` import alias and the same stand-in for `server-only`.
 */

import path from "node:path";
import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path.join(dirname, "src"),
      "server-only": path.join(dirname, "node_modules/next/dist/compiled/server-only/empty.js"),
    },
  },
  test: {
    environment: "node",
    include: ["scripts/screenshots/*.shots.tsx"],
  },
});
