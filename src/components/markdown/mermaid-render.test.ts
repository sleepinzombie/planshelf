/**
 * @file Tests for how a Mermaid block is rendered on the server, where it is shown as a code block
 * that stays when nothing can be drawn. The diagrams here are made up.
 */

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { markdownToHast } from "@/lib/markdown/processor";
import { renderMarkdown } from "./markdown";

/**
 * Renders Markdown to an HTML string.
 * @param markdown - The Markdown text.
 * @returns The HTML.
 */
const html = (markdown: string): string => renderToStaticMarkup(renderMarkdown(markdown).content);

describe("a Mermaid block rendered on the server", () => {
  it("is shown as a code block on the server, which is what stays when nothing can be drawn", () => {
    const out = html("```mermaid\nflowchart TD\n  A --> B\n```");

    expect(out).toContain("<pre><code>flowchart TD\n  A --&gt; B\n</code></pre>");
    expect(out).not.toContain("<img");
  });

  it("cannot be forged by a file that writes the element or its class itself", () => {
    const forged = html(
      '<mermaid-diagram>flowchart TD\n A --> B</mermaid-diagram>\n\n<div class="language-mermaid"><pre><code class="language-mermaid">x</code></pre></div>',
    );
    const tree = JSON.stringify(
      markdownToHast(
        '<mermaid-diagram>x</mermaid-diagram>\n\n<pre><code class="mermaid">y</code></pre>',
      ),
    );

    expect(tree).not.toContain("mermaid-diagram");
    expect(forged).not.toMatch(/<(?:mermaid-diagram|img|figure)/);
  });

  it("keeps markup in the source as text", () => {
    const out = html('```mermaid\nflowchart LR\n  A["<img src=x onerror=alert(1)>"]\n```');

    expect(out).not.toContain("<img");
    expect(out).toContain("&lt;img src=x onerror=alert(1)&gt;");
  });

  it("leaves a block whose language only starts with mermaid as a code block", () => {
    expect(html("```mermaidx\nA\n```")).toContain("<pre>");
  });
});
