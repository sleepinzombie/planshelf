/**
 * @file Splits a Markdown file into its front matter lines and its body, and puts them back
 * together. The boundaries are the ones the reader uses, so what is split here is what the rest of
 * the app sees as front matter.
 */

/** A file taken apart. */
export type DocumentParts = {
  /** The lines between the two `---` lines, without line breaks. */
  lines: string[];
  /** Everything after the line that closes the front matter, as it was written. */
  body: string;
};

/**
 * Turns every kind of line break into `\n`, so text typed in a browser and text from a file
 * compare and save the same way.
 * @param text - Any text.
 * @returns The text with `\n` line breaks only.
 * @example
 * normaliseNewlines("a\r\nb\rc"); // "a\nb\nc"
 */
export const normaliseNewlines = (text: string): string => text.replace(/\r\n?/g, "\n");

/**
 * Makes sure a text ends with exactly the one final newline a file should have, without touching
 * any other whitespace.
 * @param text - Text with `\n` line breaks.
 * @returns The text, ending in a newline.
 * @example
 * withFinalNewline("a"); // "a\n"
 */
export const withFinalNewline = (text: string): string =>
  text.endsWith("\n") ? text : `${text}\n`;

/**
 * Tells whether two texts are the same file once line endings and the final newline are
 * ignored. Any other whitespace is a real difference.
 * @param a - One text.
 * @param b - The other text.
 * @returns Whether they are the same.
 * @example
 * sameContent("a\r\n", "a"); // true
 */
export const sameContent = (a: string, b: string): boolean =>
  withFinalNewline(normaliseNewlines(a)) === withFinalNewline(normaliseNewlines(b));

/**
 * Takes a file apart at its front matter. The block has to open on the first line with `---` and
 * close with a line that starts with `---`, as the reader requires.
 * @param text - The whole file, with `\n` line breaks.
 * @returns The front matter lines and the body, or null when the file has no front matter.
 * @example
 * splitDocument("---\ntitle: A\n---\n\n# A\n"); // { lines: ["title: A"], body: "\n# A\n" }
 */
export const splitDocument = (text: string): DocumentParts | null => {
  if (!text.startsWith("---\n")) {
    return null;
  }
  const end = text.indexOf("\n---", 4);
  if (end === -1) {
    return null;
  }
  const block = text.slice(4, end);
  const lineEnd = text.indexOf("\n", end + 4);
  return {
    lines: block === "" ? [] : block.split("\n"),
    body: lineEnd === -1 ? "" : text.slice(lineEnd + 1),
  };
};

/**
 * Puts a file back together.
 * @param parts - The front matter lines and the body.
 * @returns The whole file.
 * @example
 * joinDocument({ lines: ["title: A"], body: "\n# A\n" }); // "---\ntitle: A\n---\n\n# A\n"
 */
export const joinDocument = (parts: DocumentParts): string =>
  `---\n${parts.lines.map((line) => `${line}\n`).join("")}---\n${parts.body}`;
