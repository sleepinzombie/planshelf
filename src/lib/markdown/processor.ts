/**
 * @file The pipeline that turns Markdown text into a safe tree of HTML elements.
 *
 * The order matters. The Markdown is parsed, with GitHub's extensions, and turned into HTML
 * elements, with raw HTML kept so it can be parsed like a browser would. Only then is the whole
 * tree sanitised against an allowlist. Everything the app adds itself, such as alert boxes,
 * heading ids and link attributes, comes after that, so none of it can be forged by a file and
 * none of it passes through the sanitiser.
 */

import type { Root } from "hast";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";

import { rehypeAlerts } from "./alerts";
import { rehypeAnchors } from "./anchors";
import { rehypeImageDefaults } from "./images";
import { rehypeExternalLinks } from "./links";
import { markdownSchema } from "./schema";

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  // Raw HTML is kept as a node for `rehype-raw` to parse. The footnote prefix is empty because
  // the sanitiser adds its own to every id.
  .use(remarkRehype, { allowDangerousHtml: true, clobberPrefix: "" })
  .use(rehypeRaw)
  .use(rehypeSanitize, markdownSchema)
  .use(rehypeAlerts)
  .use(rehypeAnchors)
  .use(rehypeExternalLinks)
  .use(rehypeImageDefaults);

/**
 * Turns Markdown into a sanitised tree of HTML elements.
 * @param markdown - The Markdown text, without any front matter.
 * @returns The tree. It holds only elements, attributes and links the schema allows.
 * @throws {Error} When the text is so deeply nested that it cannot be processed.
 * @example
 * markdownToHast("# Title\n\n<img src=x onerror=alert(1)>");
 */
export const markdownToHast = (markdown: string): Root =>
  processor.runSync(processor.parse(markdown)) as Root;
