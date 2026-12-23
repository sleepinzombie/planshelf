/**
 * @file Tests that the editor's live preview is as safe as the document page: every attack the
 * page is tested with is sent through the preview too, and code blocks and diagrams, which the
 * preview draws as plain text, stay inert.
 */

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { markdownToHast } from "@/lib/markdown/processor";
import { problemsWith } from "@/test/xss-checks";
import { VECTORS } from "@/test/xss-vectors";

import { renderPreview } from "./preview";

vi.mock("server-only", () => ({}));

describe("the preview", () => {
  it.each(VECTORS)("leaves nothing unsafe from %j", (vector) => {
    const output = renderToStaticMarkup(renderPreview(vector));
    expect(problemsWith(markdownToHast(vector), output)).toEqual([]);
  });

  it("shows a code block and a diagram as escaped text", () => {
    const output = renderToStaticMarkup(
      renderPreview(
        "```html\n<script>alert(1)</script>\n```\n\n```mermaid\nA-->B<img src=x onerror=y>\n```\n",
      ),
    );
    expect(output).not.toContain("<script");
    expect(output).not.toContain("<img");
    expect(output).toContain("&lt;");
  });

  it("keeps the line of a code block, which is drawn as a plain block", () => {
    const output = renderToStaticMarkup(renderPreview("Text\n\n```js\ncode\n```\n"));
    expect(output).toContain('<pre data-source-line="3">');
  });
});
