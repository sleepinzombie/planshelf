/**
 * @file Works out what a document's digest shows from its sanitised tree: how many tasks are done
 * and how many are open, overall and in each section, and the text of its Summary section. It
 * reads the tree the page already built, so it needs no second parse and no request.
 */

import type { Element, ElementContent, Root } from "hast";
import { visit } from "unist-util-visit";

import { headingOf, type Heading } from "./toc";

/** The deepest heading level that counts as a section, the same as the table of contents lists. */
const MAX_SECTION_LEVEL = 4;

/** The tasks of one section. */
export type SectionProgress = Heading & {
  /** How many of the section's own tasks are ticked. */
  done: number;
  /** How many of the section's own tasks are not. */
  open: number;
};

/** What the digest of a document shows. */
export type Digest = {
  /** How many tasks in the whole document are ticked. */
  done: number;
  /** How many tasks in the whole document are not. */
  open: number;
  /** The sections that have tasks, in document order. A task counts in the nearest heading above it. */
  sections: SectionProgress[];
  /** The content of the Summary section, without its heading and without ids. Null when there is none. */
  summary: Root | null;
};

/**
 * Whether an element is a task, and if so whether it is ticked. GitHub's task lists put a
 * checkbox first in the list item, so a checkbox further in is not the item's own.
 * @param node - An element of the sanitised tree.
 * @returns True for a ticked task, false for an open one, null when the element is not a task.
 */
const taskState = (node: Element): boolean | null => {
  if (node.tagName !== "li") {
    return null;
  }
  const box = node.children.find(
    (child): child is Element => child.type === "element" && child.tagName === "input",
  );
  return box?.properties.type === "checkbox" ? box.properties.checked === true : null;
};

/**
 * Counts the tasks of a document in one walk.
 * @param tree - The sanitised tree.
 * @returns The totals and the sections that have tasks.
 * @example
 * countTasks(markdownToHast("## A\n\n- [x] one\n- [ ] two")); // { done: 1, open: 1, sections: [...] }
 */
export const countTasks = (tree: Root): Pick<Digest, "done" | "open" | "sections"> => {
  const sections = new Map<string, SectionProgress>();
  let current: Heading | null = null;
  let done = 0;
  let open = 0;
  visit(tree, "element", (node) => {
    const heading = headingOf(node);
    if (heading) {
      // A title above every section, or a heading deeper than the table of contents lists, does
      // not start a section of its own.
      if (heading.level === 1) {
        current = null;
      } else if (heading.level <= MAX_SECTION_LEVEL) {
        current = heading;
      }
      return;
    }
    const ticked = taskState(node);
    if (ticked === null) {
      return;
    }
    done += ticked ? 1 : 0;
    open += ticked ? 0 : 1;
    if (current) {
      const section = sections.get(current.id) ?? { ...current, done: 0, open: 0 };
      section.done += ticked ? 1 : 0;
      section.open += ticked ? 0 : 1;
      sections.set(current.id, section);
    }
  });
  return { done, open, sections: [...sections.values()] };
};

/**
 * Reads the level of a heading element, whether or not it can be linked to.
 * @param node - A node of the tree.
 * @returns The level from 1 to 6, or null when the node is not a heading.
 */
const levelOf = (node: ElementContent): number | null => {
  const match = node.type === "element" ? /^h([1-6])$/.exec(node.tagName) : null;
  return match?.[1] ? Number(match[1]) : null;
};

/**
 * Takes the content of the Summary section: everything after the heading, up to the next heading
 * of the same or a higher level. The copy has no ids, because the section is on the page twice
 * and an id must be unique.
 * @param tree - The sanitised tree.
 * @returns A tree of the content, or null when there is no Summary section or it is empty.
 * @example
 * summaryOf(markdownToHast("## Summary\n\nShort.\n\n## Next")); // a tree with one paragraph
 */
export const summaryOf = (tree: Root): Root | null => {
  const children = tree.children.filter(
    (node): node is ElementContent => node.type === "element" || node.type === "text",
  );
  const start = children.findIndex(
    (node) => node.type === "element" && headingOf(node)?.text.toLowerCase() === "summary",
  );
  const first = children[start];
  if (!first) {
    return null;
  }
  const level = levelOf(first) ?? 1;
  const rest = children.slice(start + 1);
  const end = rest.findIndex((node) => (levelOf(node) ?? 7) <= level);
  const content = structuredClone(end === -1 ? rest : rest.slice(0, end));
  const copy: Root = { type: "root", children: content };
  visit(copy, "element", (node) => {
    delete node.properties.id;
  });
  const hasContent = content.some((node) => node.type === "element");
  return hasContent ? copy : null;
};

/**
 * Works out the digest of a document.
 * @param tree - The sanitised tree.
 * @returns What the digest shows.
 * @example
 * digestOf(markdownToHast("## Summary\n\nShort.\n\n## Plan\n\n- [x] one")).done; // 1
 */
export const digestOf = (tree: Root): Digest => ({ ...countTasks(tree), summary: summaryOf(tree) });
