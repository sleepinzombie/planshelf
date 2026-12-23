/**
 * @file Draws a Mermaid diagram in the browser. Mermaid is loaded the first time a page has a
 * diagram to draw and never otherwise, so a page without one does not download it.
 *
 * Mermaid runs in `stricter` mode, where a link to another site is drawn as plain text and a click
 * action does nothing, and it draws every label as SVG text and never as HTML. A diagram's own
 * configuration cannot change the security settings. A link to an address inside the app is still
 * written as a link, so that diagram is refused and its source stays on the page. The SVG is then checked again by {@link inspectSvg} and shown in an `img`
 * through a `data:` address, which lets a browser draw it but never run or load anything from it.
 * Because of that the page's Content Security Policy needs no change: the diagram's own styles
 * belong to the picture and are not the page's.
 */

import { MAX_DIAGRAM_SOURCE } from "./mermaid-blocks";
import { inspectSvg, type SvgInfo } from "./diagram-svg";

/** A diagram that was drawn and passed the checks. */
export type DrawnDiagram = SvgInfo & {
  /** The `data:` address of the picture, for an `img`. */
  src: string;
};

// Long enough for a large diagram on a slow phone, short enough that a page does not hang on one
// that never finishes.
const TIME_LIMIT_MS = 15_000;
// The body font of the page, so the text Mermaid measures to size the boxes is the text the
// picture shows.
const FONT_FAMILY = "Arial, Helvetica, sans-serif";

// Mermaid keeps its configuration and a counter of the diagrams it has drawn in one place, so
// drawings are done one after another.
let queue: Promise<unknown> = Promise.resolve();
let drawn = 0;

/**
 * Gives up on a drawing that takes too long.
 * @param work - The drawing.
 * @returns What it resolves to, or a rejection after the time limit.
 */
const withinTimeLimit = <T>(work: Promise<T>): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), TIME_LIMIT_MS);
    work.then(resolve, reject).finally(() => clearTimeout(timer));
  });

/**
 * Draws one diagram.
 * @param source - The Mermaid source.
 * @param dark - Whether to use the dark theme.
 * @returns The picture, or null when the source is not a diagram Mermaid can draw or the result
 * is not one the app will show.
 * @example
 * const picture = await drawDiagram("flowchart TD\n  A --> B", false);
 */
export const drawDiagram = (source: string, dark: boolean): Promise<DrawnDiagram | null> => {
  /**
   * Loads Mermaid, checks the source, draws it and checks the result.
   * @returns The picture, or null.
   */
  const run = async (): Promise<DrawnDiagram | null> => {
    const { default: mermaid } = await import("mermaid");
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "stricter",
      theme: dark ? "dark" : "default",
      // Off by default, and said here because a picture in a label would load an address.
      imageLabels: false,
      // Plain colours instead of CSS variables and relative colours, which a browser that does not
      // know them would ignore, leaving text unreadable.
      output: { cssVariables: false },
      fontFamily: FONT_FAMILY,
      maxTextSize: MAX_DIAGRAM_SOURCE,
      maxEdges: 300,
      suppressErrorRendering: true,
      logLevel: "fatal",
    });
    // Parsing first means a source that is not a diagram throws here, before anything is drawn,
    // so Mermaid's own error picture is never put in the page.
    await mermaid.parse(source);
    drawn += 1;
    const { svg } = await mermaid.render(`planshelf-diagram-${drawn}`, source);
    const info = inspectSvg(svg);
    return info
      ? { ...info, src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` }
      : null;
  };
  const result = queue.then(() => withinTimeLimit(run()));
  queue = result.catch(() => undefined);
  return result.catch(() => null);
};
