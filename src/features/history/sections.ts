/**
 * @file Splits a document into sections so two versions can be compared one section at a time.
 * The front matter and everything before the first heading form one section, and each heading
 * starts the next. A heading inside a code fence is text, and the front matter is never read for
 * headings. Sections are told apart by the text of their heading, so a section that moves is still
 * the same section.
 */

import GithubSlugger from "github-slugger";

import { ID_PREFIX } from "@/lib/markdown/anchors";

import { linesOf } from "@/lib/diff/diff";

/** What the section before the first heading is called. */
export const TOP_TITLE = "Top of the file";

/** One part of a document. */
export type Section = {
  /** Tells the section apart from the others in the same document. Stable across versions. */
  key: string;
  /** The heading's text, or {@link TOP_TITLE} for the part before the first heading. */
  title: string;
  /**
   * The section's lines, the heading line included. Blank lines at the end are left out, because
   * they separate the section from the next one and move whenever a section is added after it.
   */
  lines: readonly string[];
  /** The number of the section's first line in the document, starting at 1. */
  start: number;
  /**
   * The id of the heading in the rendered document, when it can be known from the heading's text
   * alone. Null for the top, and for a heading that holds Markdown, which is rendered into
   * something the text does not say.
   */
  anchor: string | null;
};

const HEADING = /^ {0,3}#{1,6}[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/;
const FENCE = /^ {0,3}(?:```|~~~)/;
// Letters, numbers and the punctuation a heading can have without anything rendering differently
// from the text.
const PLAIN_HEADING = /^[\p{L}\p{N} _.,:;'!?()/-]+$/u;

/**
 * Finds the line after the front matter.
 * @param lines - The document's lines.
 * @returns The index of the first line that is not front matter, or 0 when there is none.
 */
const bodyStart = (lines: readonly string[]): number => {
  if (lines[0] !== "---") {
    return 0;
  }
  const close = lines.findIndex((line, index) => index > 0 && line.startsWith("---"));
  return close === -1 ? 0 : close + 1;
};

/**
 * Splits a document into its sections.
 * @param text - The whole file, front matter included.
 * @returns The sections in order. The first is always the top, even when it is empty.
 * @example
 * splitSections("Intro\n\n## One\n\ntext").map((section) => section.title);
 * // ["Top of the file", "One"]
 */
export const splitSections = (text: string): Section[] => {
  const lines = linesOf(text);
  const frontMatterEnd = bodyStart(lines);
  const slugger = new GithubSlugger();
  const seen = new Map<string, number>();
  const sections: (Section & { lines: string[] })[] = [
    { key: "", title: TOP_TITLE, lines: [], start: 1, anchor: null },
  ];
  let inFence = false;
  for (const [index, line] of lines.entries()) {
    const title = index < frontMatterEnd || inFence ? undefined : HEADING.exec(line)?.[1];
    if (FENCE.test(line)) {
      inFence = !inFence;
    }
    if (title !== undefined) {
      const plain = title.replace(/\s+/g, " ").trim();
      const count = (seen.get(plain) ?? 0) + 1;
      seen.set(plain, count);
      // The slug is taken for every heading, so a repeated one gets the same suffix as on the page.
      const slug = slugger.slug(plain);
      sections.push({
        key: `${plain}#${count}`,
        title: plain,
        lines: [],
        start: index + 1,
        anchor: PLAIN_HEADING.test(plain) ? `${ID_PREFIX}${slug}` : null,
      });
    }
    sections[sections.length - 1]?.lines.push(line);
  }
  for (const section of sections) {
    while (section.lines.length > 0 && section.lines[section.lines.length - 1]?.trim() === "") {
      section.lines.pop();
    }
  }
  return sections;
};
