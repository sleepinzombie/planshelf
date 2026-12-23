/**
 * @file Measures where each source line is in the editor's two panes, for scrolling them together.
 * The text pane is measured with a hidden copy of the textarea, because a textarea that wraps long
 * lines has more visual lines than source lines and cannot say where a source line starts. The
 * preview is measured from the blocks the server marked with their source line. Both read the
 * layout, so they only run when a scroll needs them, and the caller keeps the result until the text
 * or the size changes.
 */

import { normalize, type Anchor } from "./scroll-map";

/** The styles that decide where text wraps, copied from the textarea onto its hidden copy. */
const WRAPPING_STYLES = [
  "fontFamily",
  "fontSize",
  "fontWeight",
  "fontStyle",
  "fontVariantLigatures",
  "letterSpacing",
  "lineHeight",
  "wordSpacing",
  "textIndent",
  "textTransform",
  "tabSize",
  "paddingTop",
  "paddingRight",
  "paddingBottom",
  "paddingLeft",
] as const;

/**
 * Finds where each source line of the textarea starts, as a scroll offset.
 * @param textarea - The textarea.
 * @returns The anchors, with a last one at the end of the text for the line after the last.
 * @example
 * const anchors = measureTextAnchors(textarea);
 */
export const measureTextAnchors = (textarea: HTMLTextAreaElement): Anchor[] => {
  const lines = textarea.value.split("\n");
  const computed = getComputedStyle(textarea);
  const mirror = document.createElement("div");
  mirror.setAttribute("aria-hidden", "true");
  // Setting a style property from a script is allowed by the Content Security Policy, unlike a
  // style attribute in the markup.
  for (const name of WRAPPING_STYLES) {
    mirror.style[name] = computed[name];
  }
  Object.assign(mirror.style, {
    position: "absolute",
    visibility: "hidden",
    pointerEvents: "none",
    top: "0",
    left: "0",
    boxSizing: "border-box",
    width: `${textarea.clientWidth}px`,
    whiteSpace: "pre-wrap",
    overflowWrap: "break-word",
  });
  mirror.append(
    ...lines.map((line) => {
      const row = document.createElement("div");
      // An empty line still takes a row of its own, so it needs something to hold the height.
      row.textContent = line === "" ? "\u200b" : line;
      return row;
    }),
  );
  (textarea.parentElement ?? document.body).append(mirror);
  const anchors: Anchor[] = [...mirror.children].map((row, index) => ({
    line: index + 1,
    top: (row as HTMLElement).offsetTop,
  }));
  anchors.push({ line: lines.length + 1, top: mirror.scrollHeight });
  mirror.remove();
  return normalize(anchors);
};

/**
 * Finds where each marked block of the preview starts, as a scroll offset.
 * @param pane - The scrolling element that holds the preview.
 * @param lineCount - How many lines the text has.
 * @returns The anchors, with a last one at the end of the preview for the line after the last.
 * @example
 * const anchors = measurePreviewAnchors(pane, text.split("\n").length);
 */
export const measurePreviewAnchors = (pane: HTMLElement, lineCount: number): Anchor[] => {
  const origin = pane.getBoundingClientRect().top - pane.scrollTop;
  const anchors: Anchor[] = [...pane.querySelectorAll("[data-source-line]")].flatMap((block) => {
    const line = Number(block.getAttribute("data-source-line"));
    return Number.isInteger(line) && line > 0
      ? [{ line, top: block.getBoundingClientRect().top - origin }]
      : [];
  });
  anchors.push({ line: lineCount + 1, top: pane.scrollHeight });
  return normalize(anchors);
};
