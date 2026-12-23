/**
 * @file Renders Markdown for the editor's live preview. It uses the same sanitising pipeline as the
 * document page, but with plain stand-ins for the two client components a document can hold, the code
 * block with its copy button and the diagram. The preview comes back from a server action, and a
 * client component can only be sent that way when the page that asked lists it, which the editor
 * does not. A code block is shown as plain highlighted text and a diagram as its source, which is
 * also how the page shows them until a script has drawn them. Each top-level block also says which line
 * of the text it came from, so the preview can scroll along with the text.
 */

import "server-only";

import type { ReactElement, ReactNode } from "react";

import { markdownToHast } from "@/lib/markdown/processor";
import { MERMAID_TAG } from "@/lib/markdown/mermaid-blocks";
import { markSourceLines } from "@/lib/markdown/source-lines";

import { markdownBody, treeToElements } from "./markdown";

/**
 * A code block, or a diagram's source, as plain text.
 * @param props - The component's props.
 * @param props.children - The block's content.
 * @param props.data-source-line - The line of the text the block starts on, kept so the preview can scroll to it.
 * @returns The block.
 */
const PlainBlock = ({
  children,
  "data-source-line": sourceLine,
}: {
  children?: ReactNode;
  "data-source-line"?: number;
}): ReactElement => <pre data-source-line={sourceLine}>{children}</pre>;

/**
 * Renders the text being edited for the preview.
 * @param body - The Markdown text, without front matter.
 * @returns The rendered text. When it cannot be processed, the text is shown as it is, which React
 * escapes.
 * @example
 * const preview = renderPreview("# Title\n\nSome **bold** text.");
 */
export const renderPreview = (body: string): ReactElement => {
  try {
    const tree = markSourceLines(markdownToHast(body));
    return markdownBody(treeToElements(tree, { pre: PlainBlock, [MERMAID_TAG]: PlainBlock }));
  } catch {
    console.error("Markdown: a preview could not be rendered, so it is shown as plain text.");
    return markdownBody(<pre>{body}</pre>);
  }
};
