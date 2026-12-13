/**
 * @file The table of contents of a document. It marks the section being read, which it works out
 * in the browser by watching which heading was last scrolled past. Without a script it is a plain
 * list of links.
 */

"use client";

import { useEffect, useState, type ReactElement } from "react";

import type { Heading } from "@/lib/markdown/toc";

/** How far down the window a heading counts as scrolled past, so the mark changes a little before it reaches the top. */
const TRIGGER = "-80px 0px -70% 0px";

/**
 * Renders the links.
 * @param props - The component's props.
 * @param props.shown - The headings to list.
 * @returns The list.
 * @example
 * <TocList shown={headings.filter((heading) => heading.level > 1)} />
 */
export const TocList = ({ shown }: { shown: readonly Heading[] }): ReactElement => {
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
        }
      },
      { rootMargin: TRIGGER },
    );
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [shown]);

  return (
    <ul className="space-y-1">
      {shown.map((heading) => (
        <li
          key={heading.id}
          className={heading.level - top >= 2 ? "pl-6" : heading.level - top === 1 ? "pl-3" : ""}
        >
          <a
            href={`#${heading.id}`}
            aria-current={heading.id === active ? "location" : undefined}
            className="inline-block py-1 text-muted hover:text-foreground aria-[current=location]:font-medium aria-[current=location]:text-accent lg:py-0.5"
          >
            {heading.text}
          </a>
        </li>
      ))}
    </ul>
  );
};
