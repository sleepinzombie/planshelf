/**
 * @file The two ways this app decides where a line ends, in one place. A file that is read as
 * data (front matter and the index) ends a line at every character that another tool might end it
 * at, so a value cannot hide a second line from one reader that another would see. Text that is
 * read as Markdown ends a line only where CommonMark does, so line numbers match what the editor's
 * textarea and a renderer count.
 */

/**
 * Every character that ends a line for a file read as data: a line feed, a carriage return, a
 * vertical tab, a form feed, the three file, group and record separators, the next line character
 * and the Unicode line and paragraph separators.
 */
export const DATA_LINE_BREAK = /\r\n|[\n\r\v\f\x1c-\x1e\x85\u2028\u2029]/;

/** The line ends of Markdown: a line feed, a carriage return, or both together. */
export const MARKDOWN_LINE_BREAK = /\r\n|[\n\r]/;

/**
 * Splits a file that is read as data into lines.
 * @param text - The text.
 * @returns The lines, without their line ends.
 * @example
 * dataLines("a: 1\u2028b: 2"); // ["a: 1", "b: 2"]
 */
export const dataLines = (text: string): string[] => text.split(DATA_LINE_BREAK);

/**
 * Splits Markdown into lines the way an editor counts them.
 * @param text - The text.
 * @returns The lines, without their line ends.
 * @example
 * markdownLines("a\r\nb\u2028c"); // ["a", "b\u2028c"]
 */
export const markdownLines = (text: string): string[] => text.split(MARKDOWN_LINE_BREAK);
