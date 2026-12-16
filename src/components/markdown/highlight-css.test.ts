/**
 * @file Tests for the stylesheet that colours highlighted code, which sets custom properties only
 * so the page's colour scheme decides what a token looks like.
 */

import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { highlightCss } from "@/lib/markdown/highlight-css";

import { renderMarkdown } from "./markdown";

/**
 * Renders Markdown to an HTML string.
 * @param markdown - The Markdown text.
 * @returns The HTML.
 */
const html = (markdown: string): string => renderToStaticMarkup(renderMarkdown(markdown).content);

describe("the stylesheet", () => {
  it("is the one the themes produce, so it cannot go out of date", () => {
    const file = readFileSync(new URL("./highlight.css", import.meta.url), "utf8");

    expect(file).toBe(highlightCss());
  });

  it("defines every class a token can get", () => {
    const css = highlightCss();
    const samples = [
      "```ts\nimport { a } from 'b';\nclass X<T> { @dec() m(): T { return `t${1}`; } }\n```",
      "```python\n@d\ndef f(x: int) -> str:\n    '''doc'''  # c\n    return f'{x}'\n```",
      "```bash\nif [ -f \"$A\" ]; then echo $(ls -la) | grep 'x'; fi\n```",
      "```yaml\nkey: [1, 2]\nother: &a { b: !!str c }\n```",
      "```diff\n- old\n+ new\n@@ -1 +1 @@\n```",
      "```markdown\n# Title\n**bold** _em_ `code` [l](u)\n```",
      '```json\n{"a": [true, null, 1.5, "s"]}\n```',
    ];
    const used = samples.flatMap(
      (sample) => html(sample).match(/hl-[ldiub](?:-[0-9a-f]+)?/g) ?? [],
    );

    expect(used.length).toBeGreaterThan(20);
    for (const name of new Set(used)) {
      expect(css).toContain(`.${name} {\n`);
    }
  });
});
