/**
 * @file Tests that run Mermaid itself and pass what it draws through the check, so an upgrade that
 * changes its SVG fails here and not on a page. The diagrams are made up.
 */

import { describe, expect, it } from "vitest";

import { drawDiagram } from "./draw-diagram";

/**
 * Draws a diagram and reads the SVG back out of the picture's address.
 * @param source - The Mermaid source.
 * @param dark - Whether to use the dark theme.
 * @returns The SVG text, or null when the diagram was refused.
 */
const draw = async (source: string, dark = false): Promise<string | null> => {
  const picture = await drawDiagram(source, dark);
  return picture && decodeURIComponent(picture.src.slice(picture.src.indexOf(",") + 1));
};

const DIAGRAMS: [string, string][] = [
  [
    "flowchart",
    "flowchart TD\n A[Start] -->|Yes| B[(Store)]\n subgraph one [Group]\n B\n end\n style A fill:#f96",
  ],
  ["sequence", "sequenceDiagram\n actor A\n A->>+B: Hi\n B-->>-A: Yo\n Note over A,B: note"],
  ["class", "classDiagram\n Animal <|-- Duck\n class Duck{\n +swim()\n }"],
  ["state", "stateDiagram-v2\n [*] --> Open\n Open --> [*]\n note right of Open : hi"],
  ["ER", "erDiagram\n CUSTOMER ||--o{ ORDER : places\n ORDER {\n int id PK\n }"],
  ["gantt", "gantt\n dateFormat YYYY-MM-DD\n section A\n One :done, a1, 2026-01-01, 30d"],
  ["pie", 'pie showData title Parts\n "a" : 3\n "b" : 7'],
  ["journey", "journey\n title Day\n section Morning\n Make tea: 5: Me"],
  ["mindmap", "mindmap\n root((m))\n  A\n  B"],
  ["git", 'gitGraph\n commit\n branch dev\n commit id: "x" tag: "v1"'],
  ["timeline", "timeline\n title Years\n 2002 : One\n 2004 : Two"],
  ["quadrant", "quadrantChart\n x-axis Low --> High\n A: [0.3, 0.6]"],
  ["requirement", "requirementDiagram\n requirement r {\n id: 1\n text: t\n }"],
  ["sankey", "sankey-beta\nA,B,10\nB,C,5"],
  ["XY", "xychart-beta\n x-axis [a, b]\n bar [1, 5]\n line [2, 4]"],
  ["packet", 'packet-beta\n 0-15: "source"\n 16-31: "target"'],
  ["C4", 'C4Context\n Person(a, "A")\n System(b, "B")\n Rel(a, b, "Uses")'],
  ["radar", "radar-beta\n axis a, b, c\n curve x{1,2,3}"],
  ["kanban", "kanban\n Todo\n  [Task one]"],
  ["block", "block-beta\n columns 2\n a b\n c:2"],
  ["treemap", 'treemap-beta\n"A"\n    "B": 10\n    "C": 20'],
  [
    "architecture with icons",
    "architecture-beta\n service a(database)[A]\n service b(disk)[B]\n a:R --> L:b",
  ],
  ["animated edge", "flowchart LR\n A e1@--> B\n e1@{ animate: true }"],
];

describe("drawDiagram", () => {
  it.each(DIAGRAMS)("draws a %s diagram in both themes", async (_, source) => {
    expect(await draw(source)).toMatch(/^<svg /);
    expect(await draw(source, true)).toMatch(/^<svg /);
  });

  it("writes plain colours, which every browser understands", async () => {
    expect(await draw("flowchart TD\n A --> B", true)).not.toMatch(/var\(|color\(|color-mix\(/);
  });

  it.each([
    ["a Markdown link", 'flowchart TD\n A["`see [docs](https://example.com/)`"] --> B'],
    ["an HTML link", "flowchart TD\n A[\"<a href='https://example.com/'>docs</a>\"] --> B"],
    ["a link on a node", 'flowchart TD\n A[docs] --> B\n click A "https://example.com/"'],
    ["a script link", 'flowchart TD\n A[docs] --> B\n click A href "javascript:alert(1)"'],
    ["a callback", "flowchart TD\n A[docs] --> B\n click A callback"],
  ])("draws a label with %s as text", async (_, source) => {
    const svg = await draw(source);

    expect(svg).toContain("docs");
    expect(svg).not.toMatch(/href|example\.com|javascript:/);
  });

  it.each([
    ["a relative link in a label", 'flowchart TD\n A["`[docs](page.md)`"] --> B'],
    ["a relative link on a node", 'flowchart TD\n A --> B\n click A "/page"'],
    ["a source that is not a diagram", "just some words"],
  ])("does not draw %s", async (_, source) => {
    expect(await draw(source)).toBeNull();
  });

  it.each([
    [
      "a directive",
      "%%{init: {'securityLevel': 'loose', 'imageLabels': true, 'htmlLabels': true, 'flowchart': {'htmlLabels': true}, 'output': {'cssVariables': true}, 'secure': []}}%%\n",
    ],
    [
      "front matter",
      "---\nconfig:\n  securityLevel: loose\n  imageLabels: true\n  htmlLabels: true\n  output:\n    cssVariables: true\n  secure: []\n---\n",
    ],
  ])("keeps its security settings when %s asks for others", async (_, config) => {
    const svg = await draw(
      `${config}flowchart TD\n A["<img src='https://example.com/x.png'/>"] --> B\n click B "https://example.com/"`,
    );

    expect(svg).toMatch(/^<svg /);
    expect(svg).not.toMatch(/<(?:image|img|foreignObject)|href=|var\(/);
  });

  it("does not load a picture used as a shape", async () => {
    const svg = await draw(
      'flowchart TD\n A@{ img: "https://example.com/x.png", label: "L", w: 60, h: 60 } --> B',
    );

    expect(svg).not.toMatch(/<image|example\.com/);
  });
});
