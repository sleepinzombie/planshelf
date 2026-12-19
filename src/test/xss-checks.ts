/**
 * @file The checks the XSS suites make on what the Markdown pipeline produces: only allowed
 * elements and attributes, no script or event handler, no unsafe address, and only the app's own
 * class names. The same is checked on the HTML that is finally sent. They live here so that the
 * attacks can be spread over several test files, which Vitest runs in parallel.
 */

import type { Element, Root } from "hast";
import { renderToStaticMarkup } from "react-dom/server";
import { visit } from "unist-util-visit";

import { markdownBody, treeToElements } from "@/components/markdown/markdown";
import { stripFrontMatter } from "@/lib/catalog/front-matter";
import { githubUrl } from "@/test/markdown";
import { markdownSchema } from "@/lib/markdown/schema";
import { markdownToHast } from "@/lib/markdown/processor";
import type { RepoContext } from "@/lib/markdown/context";

// A start tag, with each attribute either bare or with a quoted or unquoted value. Values are
// skipped over whole, so text that only looks like an attribute inside a quoted value, such as
// the escaped title `title="&quot; onerror=&quot;x"`, is not mistaken for one.
const START_TAG =
  /<([a-zA-Z][\w:-]*)((?:\s+[^\s"'<>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*\/?>/g;

const ATTRIBUTE = /([^\s"'<>/=]+)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?/g;

/**
 * Lists the attribute names of every start tag in some HTML.
 * @param output - The HTML.
 * @returns The names, in the order they appear.
 */
const attributeNamesIn = (output: string): string[] =>
  [...output.matchAll(START_TAG)].flatMap((tag) =>
    [...(tag[2] ?? "").matchAll(ATTRIBUTE)].map((attribute) => attribute[1] ?? ""),
  );

const ALLOWED_PROPERTIES = new Set<string>([
  "className",
  "target",
  "rel",
  "loading",
  "decoding",
  ...Object.values(markdownSchema.attributes ?? {}).flatMap((list) =>
    (list ?? []).map((item) => (Array.isArray(item) ? String(item[0]) : String(item))),
  ),
]);

// The app's own element for a Mermaid diagram. It is not in the schema, so a file cannot make one.
const ALLOWED_TAGS = new Set<string>([...(markdownSchema.tagNames ?? []), "mermaid-diagram"]);

/** Protocols a link may have. Anything else, such as `javascript:` or `data:`, is unsafe. */
const SAFE_PROTOCOLS: Record<string, string[]> = {
  href: ["http", "https", "mailto", "irc", "ircs", "xmpp"],
  src: ["http", "https"],
  longDesc: ["http", "https"],
  cite: ["http", "https"],
};

/** The class names the pipeline may produce: the app's own, and the few GitHub's HTML needs. */
const SAFE_CLASSES = [
  /^language-[\w+#.-]+$/,
  /^(task-list-item|contains-task-list|sr-only|footnotes|data-footnote-backref)$/,
  /^markdown-alert(-(note|tip|important|warning|caution|title))?$/,
  /^markdown-(image-blocked|dead-link)$/,
  /^markdown-badge(-(label|message|colour-[a-z]+))?$/,
  /^hl(-[ldiub](-[0-9a-f]{3,8})?)?$/,
];

/** Elements that must never reach the page, whatever else is true. */
const FORBIDDEN_TAGS =
  /<(script|style|iframe|frame|frameset|object|embed|applet|svg|math|form|button|select|textarea|link|meta|base|template|noscript|video|audio|source|picture|canvas|portal|dialog)\b/i;

/** Attributes that must never reach the page. */
const FORBIDDEN_ATTRIBUTES =
  /^(on[a-z]+|style|srcdoc|srcset|formaction|action|xlink:href|ping|poster)$/i;

/**
 * Finds the protocol of a URL the way a browser does, which ignores tabs and line breaks anywhere
 * and leading control characters and spaces.
 * @param url - A link or image address.
 * @returns The lower-case protocol, or null for a relative address.
 */
const protocolOf = (url: string): string | null => {
  const cleaned = url.replace(/[\t\n\r]/g, "").replace(/^[\u0000-\u0020]+/, "");
  return /^([a-z][a-z0-9+.-]*):/i.exec(cleaned)?.[1]?.toLowerCase() ?? null;
};

/**
 * Checks the invariants on one element.
 * @param node - An element of the sanitised tree.
 * @returns What is wrong with it, if anything.
 */
const elementProblems = (node: Element): string[] => {
  const problems: string[] = [];
  const at = `<${node.tagName}>`;
  if (!ALLOWED_TAGS.has(node.tagName)) {
    problems.push(`${at} is not an allowed element`);
  }
  if (
    node.tagName === "mermaid-diagram" &&
    (Object.keys(node.properties).length > 0 ||
      node.children.length !== 1 ||
      node.children[0]?.type !== "text")
  ) {
    problems.push(`${at} holds more than its source as text`);
  }
  for (const [name, value] of Object.entries(node.properties)) {
    if (!ALLOWED_PROPERTIES.has(name)) {
      problems.push(`${at} has the property ${name}`);
    }
    if (/^on/i.test(name) || name === "style" || name === "srcDoc" || name === "formAction") {
      problems.push(`${at} has the forbidden property ${name}`);
    }
    const protocols = SAFE_PROTOCOLS[name];
    if (protocols && typeof value === "string") {
      const protocol = protocolOf(value);
      if (protocol !== null && !protocols.includes(protocol)) {
        problems.push(`${at} ${name} uses the protocol ${protocol}:`);
      }
    }
    if ((name === "id" || name === "name") && !String(value).startsWith("user-content-")) {
      problems.push(`${at} has an unprefixed ${name}: ${String(value)}`);
    }
    if (name === "className") {
      for (const token of Array.isArray(value) ? value : [String(value)]) {
        if (!SAFE_CLASSES.some((pattern) => pattern.test(String(token)))) {
          problems.push(`${at} has the class ${String(token)}`);
        }
      }
    }
  }
  const src = node.properties.src;
  if (
    node.tagName === "img" &&
    (typeof src !== "string" ||
      !/^\/api\/files\/[^?#]+\.(png|jpe?g|gif|webp|avif|svg)$/i.test(src) ||
      src.includes(".."))
  ) {
    problems.push(`${at} has a source outside the app's image route: ${String(src)}`);
  }
  const href = node.properties.href;
  if (
    node.tagName === "a" &&
    typeof href === "string" &&
    !/^(#$|#user-content-|\/view\/|\/conventions|https?:|mailto:|irc:|ircs:|xmpp:)/i.test(href)
  ) {
    problems.push(`${at} has an address that was not made by the app: ${href}`);
  }
  if (node.tagName === "a" && typeof href === "string" && /^https?:/i.test(href)) {
    const rel = node.properties.rel;
    if (node.properties.target !== "_blank" || !Array.isArray(rel) || !rel.includes("noopener")) {
      problems.push(`${at} to another site can reach back to this page`);
    }
  }
  return problems;
};

/**
 * Checks the invariants on a whole tree, and on the HTML that is sent for it.
 * @param tree - The sanitised tree.
 * @param output - The HTML rendered from the same Markdown.
 * @returns Everything that is wrong, one message each. Empty when the result is safe.
 */
export const problemsWith = (tree: Root, output: string): string[] => {
  const problems: string[] = [];
  visit(tree, (node) => {
    if (node.type === "element") {
      problems.push(...elementProblems(node));
    } else if (node.type !== "text" && node.type !== "root") {
      problems.push(`the tree has a ${node.type} node`);
    }
  });
  if (FORBIDDEN_TAGS.test(output)) {
    problems.push(`the HTML has a forbidden element: ${FORBIDDEN_TAGS.exec(output)?.[0]}`);
  }
  for (const name of attributeNamesIn(output)) {
    if (FORBIDDEN_ATTRIBUTES.test(name)) {
      problems.push(`the HTML has a forbidden attribute: ${name}`);
    }
  }
  return problems;
};

/**
 * A repository with real files in it, so that attacks on links and images meet addresses that
 * resolve to something, not only addresses that lead nowhere. The document is `plans/p/doc.md`.
 */
export const RICH_REPO: RepoContext = {
  documentPath: "plans/p/doc.md",
  files: new Set([
    "README.md",
    "plans/p/doc.md",
    "plans/p/other.md",
    "plans/p/a.png",
    "plans/p/evil.svg",
    "plans/p/page.html",
    "plans/p/x",
    "assets/banner.svg",
    "api/files/assets/banner.svg",
    "docs/p/notes.md",
  ]),
  entries: new Set(["plans/p/doc.md", "plans/p/other.md", "docs/p/notes.md"]),
  repos: [],
  githubUrl,
};

/**
 * Renders Markdown and reports everything unsafe about the result. The text is processed once,
 * and both the tree checks and the HTML checks use that tree, the way a page is rendered.
 * @param markdown - The Markdown to attack the pipeline with.
 * @param repo - The repository the document is in.
 * @returns The problems. Empty when the result is safe.
 */
export const attack = (markdown: string, repo: RepoContext): string[] => {
  const tree = markdownToHast(stripFrontMatter(markdown), repo);
  return problemsWith(tree, renderToStaticMarkup(markdownBody(treeToElements(tree))));
};
