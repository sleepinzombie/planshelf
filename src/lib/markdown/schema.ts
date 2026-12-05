/**
 * @file The allowlist that decides which HTML from a Markdown file survives. Everything in a
 * Markdown file is untrusted, raw HTML included, so anything this schema does not name is
 * removed.
 *
 * It starts from the default schema, which follows GitHub's own: no scripts, styles, forms,
 * frames or SVG, no event handlers, no inline styles, and links and images limited to a few
 * protocols. It then removes the few things that default allows and Planshelf does not need.
 */

import { defaultSchema, type Options } from "rehype-sanitize";

// Attributes with no use in rendered text. The form ones do nothing without a form element, and
// a positive tab index or an access key changes how the page is operated from the keyboard.
const REMOVED_ATTRIBUTES = new Set([
  "accept",
  "acceptCharset",
  "accessKey",
  "action",
  "encType",
  "method",
  "tabIndex",
]);

/**
 * Copies a list of allowed attributes without the ones that are not needed.
 * @param list - The attributes allowed for one kind of element.
 * @returns The same list without the removed ones.
 */
const withoutRemoved = (list: NonNullable<Options["attributes"]>[string]) =>
  (list ?? []).filter(
    (item) => !REMOVED_ATTRIBUTES.has(Array.isArray(item) ? String(item[0]) : item),
  );

/**
 * The schema Markdown is sanitised with.
 *
 * - `picture` and `source` are removed: they carry `srcset`, a list of image URLs that the
 *   protocol check does not read. Images get their own handling.
 * - The contents of `script`, `style`, `iframe`, `object`, `embed`, `noscript` and `template`
 *   are dropped with the element, not left behind as visible text.
 * - Ids and names get a `user-content-` prefix, so an id in the file cannot replace a property
 *   of the page's `window` or `document`.
 */
export const markdownSchema: Options = {
  ...defaultSchema,
  tagNames: (defaultSchema.tagNames ?? []).filter((tag) => tag !== "picture" && tag !== "source"),
  attributes: Object.fromEntries(
    Object.entries(defaultSchema.attributes ?? {})
      .filter(([tag]) => tag !== "source")
      .map(([tag, list]) => [tag, withoutRemoved(list)]),
  ),
  strip: ["script", "style", "iframe", "object", "embed", "noscript", "template"],
};
