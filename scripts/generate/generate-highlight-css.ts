/**
 * @file Writes the stylesheet for highlighted code from the two Shiki themes. Run it with
 * `bun run highlight:css` after changing a theme; a test fails when the file is out of date.
 */

import { writeFileSync } from "node:fs";

import { highlightCss } from "../../src/lib/markdown/highlight-css";

writeFileSync(
  new URL("../../src/components/markdown/highlight.css", import.meta.url),
  highlightCss(),
);
