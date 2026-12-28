/**
 * @file Shows the line that resizes the panel beside a document on the screenshot page. The line is
 * only drawn by a script, so the real one is added to the still panel, which was rendered wide. It is
 * bundled for the browser by `scripts/screenshots/run.mjs`.
 */

import { createRoot } from "react-dom/client";

import { PanelHandle } from "@/features/document/panel-handle";
import { PanelWidthProvider } from "@/features/document/panel-width";

const panel = document.querySelector("aside[aria-label='About this document']");
if (panel) {
  const live = document.createElement("div");
  // The line is placed against the panel, so the element around it takes no part in the layout.
  live.className = "contents";
  panel.append(live);
  createRoot(live).render(
    <PanelWidthProvider initial={panel.clientWidth}>
      <PanelHandle />
    </PanelWidthProvider>,
  );
}
