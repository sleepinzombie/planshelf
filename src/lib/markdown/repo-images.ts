/**
 * @file Decides what every image in a document becomes. An image of the repository is served
 * through the app's own authenticated route, a shields.io badge is drawn by the app itself, and
 * every other image is replaced by its alt text, because the content security policy only allows
 * images from the app's own origin and a request to another site would also tell that site who is
 * reading the document.
 *
 * It runs after sanitising, so every address it makes is built here from what the repository
 * lists, never copied from the file.
 */

import type { Element, ElementContent, Root } from "hast";
import type { Plugin } from "unified";
import { visit } from "unist-util-visit";

import { filesHref } from "@/lib/navigation/hrefs";
import { imageTypeOf } from "@/lib/catalog/image-types";

import { parseBadge, type Badge } from "./badges";
import type { RepoContext } from "./context";
import { resolveRepoPath, splitTarget } from "./repo-paths";

const SCHEME = /^[a-z][a-z0-9+.-]*:/i;

/**
 * Builds a span.
 * @param classNames - The classes it carries.
 * @param children - What is inside it.
 * @returns The element.
 */
const span = (classNames: string[], ...children: ElementContent[]): Element => ({
  type: "element",
  tagName: "span",
  properties: { className: classNames },
  children,
});

/**
 * Builds what shows in place of an image that is not shown: its alt text.
 * @param alt - The image's alt text.
 * @returns The element.
 */
const blocked = (alt: string): Element =>
  span(["markdown-image-blocked"], { type: "text", value: alt.trim() === "" ? "image" : alt });

/**
 * Builds the element that draws a badge.
 * @param badge - The badge.
 * @returns The element.
 */
const drawBadge = (badge: Badge): Element =>
  span(
    ["markdown-badge"],
    ...(badge.label === ""
      ? []
      : [span(["markdown-badge-label"], { type: "text", value: badge.label })]),
    span(["markdown-badge-message", `markdown-badge-colour-${badge.colour}`], {
      type: "text",
      value: badge.message,
    }),
  );

/**
 * Decides what an image becomes.
 * @param image - An `img` element.
 * @param context - The repository the document is in.
 * @returns The same element with its address pointed at the app's own route, or the element that
 * takes its place.
 */
const convert = (image: Element, context: RepoContext): Element => {
  const src = image.properties.src;
  const alt = typeof image.properties.alt === "string" ? image.properties.alt : "";
  delete image.properties.longDesc;
  if (typeof src !== "string" || src === "") {
    return blocked(alt);
  }
  if (/^https?:/i.test(src)) {
    let url: URL | null = null;
    try {
      url = new URL(src);
    } catch {
      // An address that cannot be read is treated like any other image that is not shown.
    }
    const badge = url ? parseBadge(url) : null;
    return badge ? drawBadge(badge) : blocked(alt);
  }
  if (SCHEME.test(src) || src.startsWith("//")) {
    return blocked(alt);
  }
  const path = resolveRepoPath(context.documentPath, splitTarget(src).path);
  if (path === null || !context.files.has(path) || imageTypeOf(path) === null) {
    return blocked(alt);
  }
  image.properties.src = filesHref(path);
  return image;
};

/**
 * A rehype plugin that decides what every image becomes.
 * @param context - The repository the document is in.
 * @returns The transformer.
 */
export const rehypeRepoImages: Plugin<[RepoContext], Root> = (context) => (tree) => {
  visit(tree, "element", (node, index, parent) => {
    if (node.tagName === "img" && parent && index !== undefined) {
      parent.children[index] = convert(node, context);
    }
  });
};
