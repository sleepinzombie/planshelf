/**
 * @file Renders Markdown as React elements. The sanitised tree is turned into elements directly,
 * never into an HTML string, so nothing is ever inserted into the page as raw HTML. That is a
 * second layer under the sanitiser: an element or attribute it missed would still have to be
 * something React accepts.
 */

import "server-only";

import type { Root } from "hast";
import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import type { ReactElement, ReactNode } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";

import { CodeBlock } from "./code-block";
import { MermaidDiagram } from "./mermaid-diagram";
import { stripFrontMatter } from "@/lib/catalog/front-matter";

import type { RepoContext } from "@/lib/markdown/context";
import "./highlight.css";
import "./markdown.css";
import { digestOf, type Digest } from "@/lib/markdown/digest";
import { LOG_SLOT_TAG, replaceLogLists } from "@/lib/markdown/log-section";
import { MERMAID_TAG } from "@/lib/markdown/mermaid-blocks";
import { markdownToHast } from "@/lib/markdown/processor";
import { referencesOf, type MentionedReference } from "@/lib/markdown/reference-list";
import { dropRepeatedTitle } from "@/lib/markdown/repeated-title";
import { headingsOf, type Heading } from "@/lib/markdown/toc";

/** A document turned into elements, with its headings. */
export type RenderedMarkdown = {
  /** The document, wrapped in the element the Markdown styles apply to. */
  content: ReactElement;
  /** The document's headings, in order. Empty when the text could not be processed. */
  headings: Heading[];
  /** What the document's digest shows. Empty when the text could not be processed. */
  digest: RenderedDigest;
  /** The pull requests and issues the document mentions, the log's included. */
  references: MentionedReference[];
};

/** A document's digest, with its Summary section already turned into elements. */
export type RenderedDigest = Omit<Digest, "summary"> & {
  /** The content of the Summary section, or null when the document has none. */
  summary: ReactElement | null;
};

const NO_DIGEST: RenderedDigest = { done: 0, open: 0, sections: [], summary: null };

/**
 * Turns a sanitised tree into React elements.
 * @param tree - The tree made by the Markdown pipeline.
 * @param slots - What to put in the elements the app has added to the tree, by tag name. A slot for
 * a tag the tree already has, such as `pre`, replaces the component that renders it.
 * @returns The elements.
 * @example
 * const elements = treeToElements(markdownToHast(body, context));
 */
export const treeToElements = (
  tree: Root,
  slots: Readonly<Record<string, (props: { children?: ReactNode }) => ReactNode>> = {},
): ReactNode =>
  toJsxRuntime(tree, {
    Fragment,
    jsx,
    jsxs,
    // Keep `align` as the HTML attribute it is. The alternative is an inline style, which the
    // Content Security Policy does not allow.
    tableCellAlignToStyle: false,
    // A diagram is the only element the app adds that is more than HTML. It is drawn in the
    // browser. A code block gets a header with its language and a button that copies it.
    components: { [MERMAID_TAG]: MermaidDiagram, pre: CodeBlock, ...slots },
  });

/**
 * Wraps elements in the element the Markdown styles apply to.
 * @param children - The document's elements.
 * @returns The wrapped document.
 */
export const markdownBody = (children: ReactNode): ReactElement => (
  <div className="markdown-body">{children}</div>
);

/**
 * Turns Markdown into React elements, and finds the headings and the digest in the same pass.
 * @param body - The Markdown text, without front matter.
 * @param context - The repository the document is in.
 * @param log - What to show in place of the lists of the Log section, if anything.
 * @param title - The title the page shows, if the document should not repeat it.
 * @returns The elements and headings, or null when the text cannot be processed.
 */
const convert = (
  body: string,
  context: RepoContext | undefined,
  log: ReactNode,
  title: string | undefined,
): {
  elements: ReactNode;
  headings: Heading[];
  digest: RenderedDigest;
  references: MentionedReference[];
} | null => {
  try {
    const tree = markdownToHast(body, context);
    if (title !== undefined) {
      dropRepeatedTitle(tree, title);
    }
    // Read before the log's list is swapped for a card, or a reference only the log names is lost.
    const references = referencesOf(tree);
    const swapped = log !== undefined && log !== null && replaceLogLists(tree);
    /**
     * Stands in for the log's lists.
     * @returns What the page asked to show there.
     */
    const logSlot = (): ReactNode => log;
    const { summary, ...progress } = digestOf(tree);
    return {
      elements: treeToElements(tree, swapped ? { [LOG_SLOT_TAG]: logSlot } : {}),
      headings: headingsOf(tree),
      references,
      digest: { ...progress, summary: summary && markdownBody(treeToElements(summary)) },
    };
  } catch {
    // The log says nothing about the file.
    console.error("Markdown: a file could not be rendered, so it is shown as plain text.");
    return null;
  }
};

/**
 * Renders a Markdown file, and lists its headings. When it cannot be processed, the text is shown
 * as it is, which React escapes.
 * @param source - The whole file, front matter included.
 * @param context - The repository the document is in. Without one, no relative link or image
 * points anywhere.
 * @param log - What to show in place of the lists of the Log section, such as its latest entries.
 * The section's heading stays. Left out, the document is shown as it is written.
 * @param title - The title the page shows above the document. An opening heading that says the same
 * is then left out. Without it every heading is shown.
 * @returns The rendered file, its headings, its digest and the references it mentions.
 * @example
 * const { content, headings } = renderMarkdown(await snapshot.readText(entry));
 */
export const renderMarkdown = (
  source: string,
  context?: RepoContext,
  log?: ReactNode,
  title?: string,
): RenderedMarkdown => {
  const body = stripFrontMatter(source);
  const converted = convert(body, context, log, title);
  return {
    headings: converted?.headings ?? [],
    digest: converted?.digest ?? NO_DIGEST,
    references: converted?.references ?? [],
    content: markdownBody(
      converted?.elements ?? (
        <>
          <p>This file could not be rendered. Its text is shown as it is.</p>
          <pre>{body}</pre>
        </>
      ),
    ),
  };
};

/**
 * Renders a Markdown file.
 * @param props - The component's props.
 * @param props.source - The whole file, front matter included.
 * @returns The rendered Markdown.
 * @example
 * <Markdown source={await snapshot.readText(entry)} />
 */
export const Markdown = ({ source }: { source: string }): ReactElement =>
  renderMarkdown(source).content;
