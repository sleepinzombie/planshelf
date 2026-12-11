"use client";

/**
 * @file A Mermaid diagram in a document. The server renders the source as a code block, which is
 * what shows without a script and what stays when the diagram cannot be drawn. In the browser the
 * diagram is drawn from that source and shown as a picture, with the source under it.
 */

import { useEffect, useState, type ReactElement, type ReactNode } from "react";

import { drawDiagram, type DrawnDiagram } from "@/lib/markdown/draw-diagram";

type State =
  { status: "source" } | { status: "failed" } | { status: "drawn"; picture: DrawnDiagram };

const DARK = "(prefers-color-scheme: dark)";

/**
 * Reads the diagram's source out of the element's children, which the Markdown stage makes one
 * text node.
 * @param children - What React passes to the element.
 * @returns The text, or an empty text when there is none.
 */
const sourceOf = (children: ReactNode): string =>
  typeof children === "string"
    ? children
    : Array.isArray(children)
      ? children.filter((child): child is string => typeof child === "string").join("")
      : "";

/**
 * Renders a diagram.
 * @param props - The component's props.
 * @param props.children - The Mermaid source, as text.
 * @returns The source as a code block, or the drawn diagram with its source under it.
 * @example
 * <MermaidDiagram>{"flowchart TD\n  A --> B"}</MermaidDiagram>
 */
export const MermaidDiagram = ({ children }: { children?: ReactNode }): ReactElement | null => {
  const source = sourceOf(children);
  const [state, setState] = useState<State>({ status: "source" });

  useEffect(() => {
    let current = true;
    const scheme = window.matchMedia(DARK);
    /**
     * Draws the diagram in the colour scheme the page has now: the one the viewer chose, or the
     * system's when they have not chosen.
     */
    const draw = (): void => {
      const forced = document.documentElement.dataset.theme;
      const dark = forced === undefined ? scheme.matches : forced === "dark";
      void drawDiagram(source, dark).then((picture) => {
        if (current) {
          setState(picture ? { status: "drawn", picture } : { status: "failed" });
        }
      });
    };
    draw();
    scheme.addEventListener("change", draw);
    const watcher = new MutationObserver(draw);
    watcher.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => {
      current = false;
      scheme.removeEventListener("change", draw);
      watcher.disconnect();
    };
  }, [source]);

  if (source.trim() === "") {
    return null;
  }
  const code = (
    <pre>
      <code>{source}</code>
    </pre>
  );
  if (state.status !== "drawn") {
    return (
      <>
        {code}
        {state.status === "failed" && (
          <p role="status" className="markdown-diagram-note">
            This diagram could not be drawn, so its source is shown.
          </p>
        )}
      </>
    );
  }
  return (
    <figure className="markdown-diagram">
      {/* The picture is a data address of an SVG that was checked, so it is not an image the
          optimiser could load, and its size is set from the SVG's own view box. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={state.picture.src}
        width={state.picture.width}
        height={state.picture.height}
        alt="A diagram. Its source is below the picture."
      />
      <details>
        <summary>Diagram source</summary>
        {code}
      </details>
    </figure>
  );
};
