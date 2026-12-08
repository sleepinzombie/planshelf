/**
 * @file A fenced code block in a document: the block itself under a small header that names its
 * language and has a button that copies the code. The block's content is rendered on the server,
 * and the button reads the text out of it when it is pressed, so the copy is exactly what is shown.
 * Without a script the button is not shown at all.
 */

"use client";

import {
  Children,
  isValidElement,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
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
 * Subscribes to nothing. It is only here so a value can differ between the server and the browser.
 * @returns A function that unsubscribes, which does nothing.
 */
const subscribe = (): (() => void) => () => undefined;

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
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [copied, setCopied] = useState(false);
  const interactive = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const language = languageOf(children);

  useEffect(() => () => clearTimeout(timer.current), []);

  /**
   * Copies the block's text to the clipboard and says so for a moment.
   * @returns Nothing.
   */
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(block.current?.textContent ?? "");
    } catch {
      return;
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), COPIED_FOR);
  };

  return (
    <div className="markdown-code">
      <div className="markdown-code-header">
        <small>{language}</small>
        {interactive && (
          <button
            type="button"
            aria-label={copied ? "Code copied" : "Copy code"}
            onClick={() => void copy()}
          >
            {copied ? "Copied" : "Copy"}
          </button>
        )}
      </div>
      <pre ref={block}>{children}</pre>
    </div>
  );
};
