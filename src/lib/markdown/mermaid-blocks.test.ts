/**
 * @file Tests for finding Mermaid blocks in a document and how they are rendered on the server.
 * The diagrams here are made up.
 */

import { describe, expect, it } from "vitest";

import { MAX_DIAGRAM_SOURCE } from "./mermaid-blocks";
import { markdownToHast } from "./processor";

describe("a fenced Mermaid block", () => {
  it("becomes a diagram element that holds its source as text and nothing else", () => {
    const tree = markdownToHast("```mermaid\nflowchart TD\n  A --> B\n```");
    const diagram = tree.children.find(
      (node) => node.type === "element" && node.tagName === "mermaid-diagram",
    );

    expect(diagram).toMatchObject({
      properties: {},
      children: [{ type: "text", value: "flowchart TD\n  A --> B\n" }],
    });
    expect(JSON.stringify(tree)).not.toContain('"tagName":"pre"');
  });

  it("is found in any case, in a list and in a quote, and every block gets its own element", () => {
    const tree = markdownToHast(
      '- ```Mermaid\n  graph TD\n    A --> B\n  ```\n\n> ```mermaid\n> pie\n>   "a" : 1\n> ```\n',
    );

    expect(JSON.stringify(tree).match(/"tagName":"mermaid-diagram"/g)).toHaveLength(2);
  });

  it("leaves other languages, and a block that is empty or too large, as code blocks", () => {
    const empty = markdownToHast("```mermaid\n\n```");
    const large = markdownToHast(`\`\`\`mermaid\n${"A --> B\n".repeat(MAX_DIAGRAM_SOURCE)}\`\`\``);
    const other = markdownToHast("```text\nflowchart TD\n```");

    for (const tree of [empty, large, other]) {
      expect(JSON.stringify(tree)).not.toContain("mermaid-diagram");
    }
  });
});
