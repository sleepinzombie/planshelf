/**
 * @file Renders Markdown as React elements. The sanitised tree is turned into elements directly,
 * never into an HTML string, so nothing is ever inserted into the page as raw HTML. That is a
 * second layer under the sanitiser: an element or attribute it missed would still have to be
 * something React accepts.
 */

import "server-only";

import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import type { ReactElement, ReactNode } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";

import { stripFrontMatter } from "@/lib/plans/front-matter";

import "./markdown.css";
import { markdownToHast } from "./processor";

/**
 * Turns Markdown into React elements.
 * @param body - The Markdown text, without front matter.
 * @returns The elements, or null when the text cannot be processed.
 */
const toElements = (body: string): ReactNode => {
  try {
    return toJsxRuntime(markdownToHast(body), {
      Fragment,
      jsx,
      jsxs,
      // Keep `align` as the HTML attribute it is. The alternative is an inline style, which the
      // Content Security Policy does not allow.
      tableCellAlignToStyle: false,
    });
  } catch {
    // The log says nothing about the file.
    console.error("Markdown: a file could not be rendered, so it is shown as plain text.");
    return null;
  }
};

/**
 * Renders a Markdown file. When it cannot be processed, the text is shown as it is, which React
 * escapes.
 * @param props - The component's props.
 * @param props.source - The whole file, front matter included.
 * @returns The rendered Markdown.
 * @example
 * <Markdown source={await snapshot.readText(entry)} />
 */
export const Markdown = ({ source }: { source: string }): ReactElement => {
  const body = stripFrontMatter(source);
  const elements = toElements(body);
  return (
    <div className="markdown-body">
      {elements ?? (
        <>
          <p>This file could not be rendered. Its text is shown as it is.</p>
          <pre>{body}</pre>
        </>
      )}
    </div>
  );
};
