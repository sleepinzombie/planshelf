/**
 * @file Helpers for tests that render a component to HTML and look at what a person would see.
 */

import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

/**
 * Renders an element to HTML text.
 * @param element - The element.
 * @returns The HTML.
 */
export const html = (element: ReactElement): string => renderToStaticMarkup(element);

/**
 * Escapes text so it matches itself, and nothing else, inside a regular expression. Backslashes
 * are escaped too, so no character in the text can change what the expression means.
 * @param text - The text to match.
 * @returns The text with every character that has a meaning in a regular expression escaped.
 * @example
 * escapeRegExp("a.b?c\\d"); // "a\\.b\\?c\\\\d"
 */
export const escapeRegExp = (text: string): string => text.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&");

/**
 * Checks that some HTML has a link to an address with some text, whatever order its attributes
 * are printed in.
 * @param out - The HTML.
 * @param href - The address, as it is written in the HTML.
 * @param text - The link's text.
 * @returns Whether the link is there.
 */
export const hasLink = (out: string, href: string, text: string): boolean =>
  new RegExp(`<a [^>]*href="${escapeRegExp(href)}"[^>]*>${escapeRegExp(text)}</a>`).test(out);
