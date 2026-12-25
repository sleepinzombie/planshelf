/**
 * @file Opens the real command palette on the screenshot page and types a query into it. The search
 * route is answered from the made-up content in `fixtures.ts`, so the palette shows results without a
 * server. It is bundled for the browser by `scripts/screenshots/run.mjs`.
 */

import { createRoot } from "react-dom/client";

import { CommandPalette } from "@/components/shell/command-palette/command-palette";
import { OPEN_PALETTE } from "@/components/shell/command-palette/use-palette-dialog";

import { paletteAnswer } from "./fixtures/dashboard";

/** What is typed into the palette. */
const QUERY = "retry";

/**
 * Answers the palette's search from the made-up content.
 * @returns The answer.
 */
window.fetch = async (): Promise<Response> => Response.json(paletteAnswer);

const root = document.getElementById("palette-root");
if (root) {
  createRoot(root).render(<CommandPalette />);
}

setTimeout(() => {
  window.dispatchEvent(new Event(OPEN_PALETTE));
  const field = document.querySelector<HTMLInputElement>("input[role='combobox']");
  if (field) {
    // React tracks the value of a controlled field, so set it the way a keystroke would.
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(field, QUERY);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }
}, 300);
