/**
 * @file A fenced code block in a document: the block itself under a small header that names its
 * language and has a button that copies the code. The block's content is rendered on the server,
 * and the button reads the text out of it when it is pressed, so the copy is exactly what is shown.
 * Without a script the button is not shown at all.
 */

"use client";

import { useClipboard, useHydrated } from "@altalyst/hookify";
import {
  Children,
  isValidElement,
  useRef,
  type ComponentPropsWithoutRef,
  type ReactElement,
} from "react";

/** How long the button says it has copied, in milliseconds. */
const COPIED_FOR = 1500;

const LANGUAGE = /(?:^|\s)language-(\S+)/;

/**
 * Finds the language a block was fenced with, from the class of the `code` element inside it.
 * @param children - What React passes to the `pre`.
 * @returns The language, or an empty text when none was given.
 */
const languageOf = (children: ComponentPropsWithoutRef<"pre">["children"]): string => {
  for (const child of Children.toArray(children)) {
    if (isValidElement<{ className?: unknown }>(child)) {
      const match = LANGUAGE.exec(String(child.props.className ?? ""));
      if (match?.[1]) {
        return match[1];
      }
    }
  }
  return "";
};

/**
 * Renders a code block.
 * @param props - The props of the `pre` element.
 * @param props.children - The `code` element inside the block.
 * @returns The block with its header.
 * @example
 * <CodeBlock><code className="language-ts">const a = 1;</code></CodeBlock>
 */
export const CodeBlock = ({ children }: ComponentPropsWithoutRef<"pre">): ReactElement => {
  const block = useRef<HTMLPreElement>(null);
  const { copy, copied } = useClipboard({ timeout: COPIED_FOR });
  const interactive = useHydrated();
  const language = languageOf(children);

  return (
    <div className="markdown-code">
      <div className="markdown-code-header">
        <small>{language}</small>
        {interactive && (
          <button
            type="button"
            aria-label={copied ? "Code copied" : "Copy code"}
            onClick={() => void copy(block.current?.textContent ?? "")}
          >
            {copied ? "Copied" : "Copy"}
          </button>
        )}
      </div>
      <pre ref={block}>{children}</pre>
    </div>
  );
};
