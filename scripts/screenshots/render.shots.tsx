/**
 * @file Renders the pages of the README's screenshots to static HTML files, using the app's own
 * components and the made-up content in `fixtures.ts`. It runs under Vitest, which gives it the app's
 * import alias and a stand-in for `server-only`, and is started by `scripts/screenshots/run.mjs`,
 * which needs a built app first because it links the built stylesheet and fonts.
 *
 * The pages are written into the build's chunk folder, so the stylesheet's relative font addresses
 * resolve and the screenshots use the same typeface as the app.
 */

import { writeFileSync } from "node:fs";
import path from "node:path";

import { describe, it, vi } from "vitest";

// The page the render pretends to be on is kept in `render/location.ts`, which the stand-ins read.
vi.mock("next/navigation", async (importOriginal) => {
  const { where } = await import("./render/location");
  return {
    ...(await importOriginal<typeof import("next/navigation")>()),
    /**
     * The address of the page being rendered.
     * @returns The path.
     */
    usePathname: () => where.path,
    /**
     * The query of the page being rendered.
     * @returns The query, as a search parameters object.
     */
    useSearchParams: () => new URLSearchParams(where.query),
    /**
     * A router that goes nowhere.
     * @returns The router.
     */
    useRouter: () => ({
      /**
       * Does nothing.
       * @returns Nothing.
       */
      push: () => undefined,
      /**
       * Does nothing.
       * @returns Nothing.
       */
      back: () => undefined,
      /**
       * Does nothing.
       * @returns Nothing.
       */
      forward: () => undefined,
    }),
  };
});

// The editor's actions run on the server and nothing runs in the picture, so they are stand-ins.
vi.mock("@/features/editor/edit-action", () => ({
  /**
   * A stand-in for the action that reviews and saves.
   * @returns The idle state.
   */
  editEntry: async () => ({ status: "idle" }),
}));
vi.mock("@/features/editor/create-action", () => ({
  /**
   * A stand-in for the action that reviews and saves a new entry.
   * @returns The idle state.
   */
  createEntry: async () => ({ status: "idle" }),
}));
vi.mock("@/features/editor/preview-action", () => ({
  /**
   * A stand-in for the action that renders the preview.
   * @returns Nothing.
   */
  previewMarkdown: async () => null,
}));

import { withDiagrams } from "./diagrams";
import { browsePages } from "./render/browse-pages";
import { documentPages } from "./render/document-pages";
import { editorPages } from "./render/editor-pages";
import { CHUNKS, builtAssets, pageDocument } from "./render/frame";

describe("README screenshots", () => {
  it("renders every page, in light and dark", async () => {
    const assets = builtAssets();
    const pages = { ...browsePages(), ...documentPages(), ...editorPages() };
    for (const [name, body] of Object.entries(pages)) {
      for (const theme of ["light", "dark"] as const) {
        writeFileSync(
          path.join(CHUNKS, `shot-${name}-${theme}.html`),
          pageDocument(
            name === "diagrams" ? await withDiagrams(body, theme === "dark") : body,
            // The public home page is always light, so its dark picture is the light one.
            name.startsWith("home") ? "light" : theme,
            assets,
          ),
        );
      }
    }
  });
});
