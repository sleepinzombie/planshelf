/**
 * @file Finds the short summary of a plan or doc, as plain text. It comes from a `summary` field in
 * the front matter, or when there is none from the first paragraph of the Summary section. The
 * text is only ever shown as text, never as markup, so Markdown in it is flattened rather than
 * rendered, and the result is cut to a length that fits in a list.
 */

import { markdownLines } from "@/lib/text/lines";

import { stripFrontMatter } from "./front-matter";

/** The longest summary, in characters, before it is cut at a sentence or a word. */
export const MAX_SUMMARY_LENGTH = 200;

// A sentence is only a good place to cut when it leaves enough text to say something.
const MIN_SENTENCE_LENGTH = 60;

const SUMMARY_HEADING = /^ {0,3}#{1,6}[ \t]+summary[ \t#]*$/i;
const ANY_HEADING = /^ {0,3}#{1,6}(?:[ \t]|$)/;
const FENCE = /^ {0,3}(?:```|~~~)/;
// What a block that is not prose starts with: a table row or an indented code line.
const NOT_PROSE = /^(?:\||(?: {4}|\t))/;
// A YAML block scalar indicator, which this reader cannot follow onto the lines below it.
const BLOCK_SCALAR = /^[>|][+-]?\d*$/;

/**
 * Cuts a text to {@link MAX_SUMMARY_LENGTH}, at the end of a sentence when one is near the end and
 * otherwise at a word, with an ellipsis. White space is collapsed first.
 * @param text - Any text.
 * @returns The text on one line, no longer than the limit plus an ellipsis.
 * @example
 * shorten("One.   Two."); // "One. Two."
 */
export const shorten = (text: string): string => {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= MAX_SUMMARY_LENGTH) {
    return flat;
  }
  const head = flat.slice(0, MAX_SUMMARY_LENGTH);
  const sentenceEnd = Math.max(
    head.lastIndexOf(". "),
    head.lastIndexOf("! "),
    head.lastIndexOf("? "),
  );
  if (sentenceEnd >= MIN_SENTENCE_LENGTH) {
    return head.slice(0, sentenceEnd + 1);
  }
  const wordEnd = head.lastIndexOf(" ");
  return `${(wordEnd > 0 ? head.slice(0, wordEnd) : head).replace(/[\s,;:.-]+$/, "")}…`;
};

// What follows a "<" when it opens a tag, a closing tag, a comment or a declaration.
const TAG_START = /[a-zA-Z/!?]/;

/**
 * Takes the tags out of a text in one pass, from each opener to the next ">", or to the end when
 * a tag is never closed. It reads the text character by character instead of replacing a pattern,
 * so the text it leaves is only ever what lay outside a tag.
 * @param text - Any text.
 * @returns The text outside the tags.
 */
const skipTags = (text: string): string => {
  let kept = "";
  let index = 0;
  while (index < text.length) {
    if (text[index] === "<" && TAG_START.test(text[index + 1] ?? "")) {
      const close = text.indexOf(">", index + 1);
      if (close === -1) {
        break;
      }
      index = close + 1;
    } else {
      kept += text[index];
      index += 1;
    }
  }
  return kept;
};

/**
 * Removes HTML tags from a text, including one that is never closed, so nothing that starts a tag
 * is left in the summary. It runs until nothing changes, because removing a tag can join the text
 * around it into a new one.
 * @param text - Any text, on one line or more.
 * @returns The text without anything that reads as a tag.
 * @example
 * withoutTags("a <b>bold</b> <<i>script>"); // "a bold "
 */
const withoutTags = (text: string): string => {
  let previous: string;
  let current = text;
  do {
    previous = current;
    current = skipTags(previous);
  } while (current !== previous);
  return current;
};

/**
 * Flattens the Markdown of one line of text into plain text: links keep their words, images keep
 * their alt text, and code, emphasis, strikethrough, quote marks, list markers and checkboxes are
 * dropped. HTML tags are left for {@link withoutTags}, which has to see the whole paragraph
 * because a tag can run over more than one line.
 * @param line - One line of Markdown.
 * @returns The line as plain text.
 */
const flatten = (line: string): string =>
  line
    .replace(/^\s{0,3}(?:>\s?)+/, "")
    .replace(/^\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?/, "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\[[^\]]*\]/g, "$1")
    .replace(/`+([^`]*)`+/g, "$1")
    .replace(/(\*\*|__|~~)(?=\S)(.+?)(?<=\S)\1/g, "$2")
    .replace(/\*(?=\S)([^*]+?)(?<=\S)\*/g, "$1")
    .replace(/(^|\s)_(?=\S)([^_]+?)(?<=\S)_(?=\s|[.,;:!?)]|$)/g, "$1$2");

/**
 * Takes the first paragraph under the first Summary heading outside a code fence. The paragraph
 * ends at a blank line, the next heading or a code fence. A section that starts with something
 * that is not prose, such as a table, has no summary.
 * @param body - The text of a file, without its front matter.
 * @returns The paragraph's lines, empty when there is no usable one.
 */
const firstParagraph = (body: string): string[] => {
  const lines = markdownLines(body);
  let inFence = false;
  let start = -1;
  for (const [index, line] of lines.entries()) {
    if (FENCE.test(line)) {
      inFence = !inFence;
    } else if (!inFence && SUMMARY_HEADING.test(line)) {
      start = index + 1;
      break;
    }
  }
  if (start === -1) {
    return [];
  }
  const rest = lines.slice(start);
  const first = rest.findIndex((line) => line.trim() !== "");
  const paragraph: string[] = [];
  for (const line of first === -1 ? [] : rest.slice(first)) {
    if (line.trim() === "" || ANY_HEADING.test(line) || FENCE.test(line)) {
      break;
    }
    paragraph.push(line);
  }
  return paragraph[0] === undefined || NOT_PROSE.test(paragraph[0]) ? [] : paragraph;
};

/**
 * Finds the summary of an entry.
 * @param field - The `summary` field of the front matter, if it has one. A single line is read, so
 * a block such as `summary: >` counts as none.
 * @param text - The whole file, front matter included.
 * @returns The summary as plain text, or an empty string when the file has none.
 * @example
 * entrySummary("A short note.", ""); // "A short note."
 * entrySummary(undefined, "## Summary\n\nWhat this **does**.\n\n## Next"); // "What this does."
 */
export const entrySummary = (field: string | undefined, text: string): string => {
  if (field !== undefined && field !== "" && !BLOCK_SCALAR.test(field)) {
    return shorten(field);
  }
  return shorten(withoutTags(firstParagraph(stripFrontMatter(text)).map(flatten).join("\n")));
};
