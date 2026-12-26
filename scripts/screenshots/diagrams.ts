/**
 * @file The page of made-up Mermaid diagrams. No script runs in the picture, so the diagrams are
 * drawn here with the app's own code and put where a browser would show them.
 */

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { drawDiagram } from "@/lib/markdown/draw-diagram";

const SOURCES = [
  `flowchart LR
  A[Event arrives] --> B{Endpoint up?}
  B -->|Yes| C[(Delivery log)]
  B -.->|No| D([Retry queue])
  D --> B`,
  `sequenceDiagram
  participant App
  participant Worker
  App->>+Worker: Deliver event
  Worker-->>-App: Delivered
  Note over App,Worker: Six attempts at most`,
  `erDiagram
  ENDPOINT ||--o{ DELIVERY : receives
  DELIVERY {
    int id PK
    string status
  }`,
  `architecture-beta
  group api(cloud)[Billing]
  service db(database)[Deliveries] in api
  service worker(server)[Worker] in api
  db:R -- L:worker`,
];

/** A document that holds only the diagrams. */
export const diagramsText = [
  "# Webhook delivery diagrams",
  ...SOURCES.map((source) => `\`\`\`mermaid\n${source}\n\`\`\``),
].join("\n\n");

/**
 * Replaces each diagram's source with its picture, the way the page does in a browser.
 * @param html - The rendered page.
 * @param dark - Whether to draw for the dark theme.
 * @returns The page with the diagrams drawn.
 */
export const withDiagrams = async (html: string, dark: boolean): Promise<string> => {
  let result = html;
  for (const source of SOURCES) {
    const code = renderToStaticMarkup(
      createElement("pre", null, createElement("code", null, `${source}\n`)),
    );
    const picture = await drawDiagram(source, dark);
    if (!picture || !result.includes(code)) {
      throw new Error("A diagram of the screenshots could not be drawn or found.");
    }
    const image = createElement("img", { ...picture, alt: "" });
    result = result.replace(code, () =>
      renderToStaticMarkup(createElement("figure", { className: "markdown-diagram" }, image)),
    );
  }
  return result;
};
