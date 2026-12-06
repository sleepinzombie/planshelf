/**
 * @file Tests for the coloured code blocks and the stylesheet that defines their classes.
 */

import { readFileSync } from "node:fs";

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { highlightCss } from "./highlight-css";
import { renderMarkdown } from "./render";

/**
 * Renders Markdown to an HTML string.
 * @param markdown - The Markdown text.
 * @returns The HTML.
 */
const html = (markdown: string): string => renderToStaticMarkup(renderMarkdown(markdown).content);

/**
 * Reads the text out of rendered HTML.
 * @param out - HTML made of spans and text only.
 * @returns The text, with the entities for the characters React escapes turned back.
 */
const textOf = (out: string): string =>
  out
    .replace(/<[^>]*>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&");

describe("a fenced code block with a known language", () => {
  const out = html("```ts\nconst answer: number = 42; // done\n```");

  it("is split into coloured tokens", () => {
    expect(out).toMatch(/<span class="hl hl-l-[0-9a-f]+ hl-d-[0-9a-f]+">const<\/span>/);
  });

  it("keeps its text exactly, with the final newline", () => {
    expect(textOf(out.match(/<code[^>]*>([\s\S]*)<\/code>/)?.[1] ?? "")).toBe(
      "const answer: number = 42; // done\n",
    );
  });

  it("never carries an inline style", () => {
    expect(out).not.toMatch(/style=/);
  });

  it("is found by an alias and by a name in any case", () => {
    expect(html("```sh\necho hi\n```")).toContain('class="hl ');
    expect(html('```JSON\n{"a": 1}\n```')).toContain('class="hl ');
  });

  it("keeps markup in the code as text", () => {
    const attack = html('```html\n<script>alert("x")</script>\n```');

    expect(attack).not.toContain("<script");
    expect(attack).toContain("&lt;");
    expect(textOf(attack)).toContain('<script>alert("x")</script>');
  });
});

describe("a fenced code block that cannot be coloured", () => {
  it("stays plain when the language is unknown", () => {
    const out = html("```nosuchlanguage\nsome text\n```");

    expect(out).not.toContain("<span");
    expect(out).toContain("some text");
  });

  it("stays plain when it has no language", () => {
    expect(html("```\nsome text\n```")).not.toContain("<span");
  });

  it("stays plain when it is too large", () => {
    expect(html(`\`\`\`ts\n${"const a = 1;\n".repeat(5000)}\`\`\``)).not.toContain('class="hl ');
  });

  it("stays plain when the file asks for the classes itself", () => {
    expect(html('<pre><code><span class="hl hl-l-005cc5">x</span></code></pre>')).not.toContain(
      "hl-l-",
    );
  });
});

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
