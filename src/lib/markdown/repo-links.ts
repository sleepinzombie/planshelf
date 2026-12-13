/**
 * @file Points the links in a document at the right place. Links to other documents of the
 * repository become routes of the app, links to its other files go to GitHub, and a link to
 * anything that is not in the repository goes nowhere instead of to a page that does not exist.
 *
 * It runs after sanitising, so every address it makes is built here from what the repository
 * lists, never copied from the file.
 */

import type { Root } from "hast";
import type { Plugin } from "unified";
import { visit } from "unist-util-visit";

import { CONVENTIONS_HREF, viewHref } from "@/lib/navigation/hrefs";
import { README_PATH } from "@/lib/catalog/entries";

import { ID_PREFIX } from "./anchors";
import type { RepoContext } from "./context";
import { resolveRepoPath, splitTarget } from "./repo-paths";

const SCHEME = /^[a-z][a-z0-9+.-]*:/i;

/**
 * Makes the fragment of a link to another document match the ids of its headings, which are
 * lower case and carry the prefix that stops them replacing properties of the page.
 * @param fragment - What follows the `#`, still encoded.
 * @returns The fragment to use, or an empty text for none.
 */
const headingFragment = (fragment: string): string => {
  if (fragment === "") {
    return "";
  }
  let decoded = fragment;
  try {
    decoded = decodeURIComponent(fragment);
  } catch {
    // A fragment that is not valid encoding is used as it was written.
  }
  return `#${encodeURIComponent(`${ID_PREFIX}${decoded.toLowerCase()}`)}`;
};

/**
 * A rehype plugin that rewrites relative links. Links within the page, links with a scheme such
 * as `https:` or `mailto:`, are left as they are.
 * @param context - The repository the document is in.
 * @returns The transformer.
 */
export const rehypeRepoLinks: Plugin<[RepoContext], Root> = (context) => (tree) => {
  visit(tree, "element", (node) => {
    const href = node.properties.href;
    if (
      node.tagName !== "a" ||
      typeof href !== "string" ||
      href.startsWith("#") ||
      SCHEME.test(href)
    ) {
      return;
    }
    const target = splitTarget(href);
    const path = resolveRepoPath(context.documentPath, target.path);
    if (path === README_PATH) {
      node.properties.href = `${CONVENTIONS_HREF}${headingFragment(target.fragment)}`;
    } else if (path !== null && context.entries.has(path)) {
      node.properties.href = `${viewHref(path)}${headingFragment(target.fragment)}`;
    } else if (path !== null && context.files.has(path)) {
      node.properties.href = context.githubUrl(path);
    } else {
      // The link is kept as text that cannot be followed, so it is clear where a link was.
      delete node.properties.href;
      node.properties.className = ["markdown-dead-link"];
    }
  });
};
