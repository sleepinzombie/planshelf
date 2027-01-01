/**
 * @file The table of contents of a document. It marks the section being read, which it works out
 * in the browser by watching which heading was last scrolled past, and keeps that section in view when
 * the list is longer than its box. Without a script it is a plain list of links.
 */

"use client";

import { useEffect, useRef, useState, type ReactElement } from "react";

import type { Heading } from "@/lib/markdown/toc";

/** The share of the window, from its top, in which a heading can be noticed. */
const TRIGGER_SHARE = 0.3;

/** How far down the window a heading counts as scrolled past, so the mark changes a little before it reaches the top. */
const TRIGGER = `-80px 0px -${(1 - TRIGGER_SHARE) * 100}% 0px`;

/** The indent of a heading by how many levels it is below the highest one shown. */
const INDENT = ["pl-3", "pl-6", "pl-9"];

/** How much of the list stays in view around the marked link, in pixels. */
const MARGIN = 48;

/**
 * Scrolls the box around the list, and never the page, just enough to show the marked link. A box
 * that does not scroll, as on a phone, is left alone. At the first section the box goes back to its
 * top instead, so what is above the list, such as the status, is in view where the document starts.
 * @param list - The list.
 */
const showMarked = (list: HTMLElement | null): void => {
  const box = list?.closest("details");
  const link = list?.querySelector("[aria-current]");
  if (!box || !link || box.scrollHeight <= box.clientHeight) {
    return;
  }
  if (link === list?.querySelector("a")) {
    box.scrollTop = 0;
    return;
  }
  const { top, bottom } = box.getBoundingClientRect();
  const marked = link.getBoundingClientRect();
  if (marked.top < top + MARGIN) {
    box.scrollTop -= top + MARGIN - marked.top;
  } else if (marked.bottom > bottom - MARGIN) {
    box.scrollTop += marked.bottom - bottom + MARGIN;
  }
};

/**
 * Renders the links.
 * @param props - The component's props.
 * @param props.shown - The headings to list.
 * @returns The list.
 * @example
 * <TocList shown={headings.filter((heading) => heading.level > 1)} />
 */
export const TocList = ({ shown }: { shown: readonly Heading[] }): ReactElement => {
  const list = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState<string | null>(null);
  const top = Math.min(...shown.map((heading) => heading.level));

  useEffect(() => {
    const targets = shown
      .map((heading) => document.getElementById(heading.id))
      .filter((target): target is HTMLElement => target !== null);
    if (targets.length === 0) {
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        // The last heading that entered the trigger area is the section being read.
        const entered = entries.filter((entry) => entry.isIntersecting).at(-1);
        if (entered) {
          setActive(entered.target.id);
        } else if (targets[0]!.getBoundingClientRect().top > window.innerHeight * TRIGGER_SHARE) {
          // Nothing has been scrolled past yet, because a tall title leaves the first heading below
          // the trigger area, at the start of the document and on the way back to it.
          setActive(targets[0]!.id);
        }
      },
      { rootMargin: TRIGGER },
    );
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [shown]);

  useEffect(() => showMarked(list.current), [active]);

  return (
    <ul ref={list} className="border-l border-line">
      {shown.map((heading) => (
        <li key={heading.id}>
          <a
            href={`#${heading.id}`}
            aria-current={heading.id === active ? "location" : undefined}
            className={`-ml-px block border-l-2 border-transparent py-1.5 break-words text-muted hover:text-foreground aria-[current=location]:border-accent aria-[current=location]:font-medium aria-[current=location]:text-foreground xl:py-1 ${INDENT[Math.min(heading.level - top, 2)]}`}
          >
            {heading.text}
          </a>
        </li>
      ))}
    </ul>
  );
};
