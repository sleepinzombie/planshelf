/**
 * @file The command palette: a dialog opened with Cmd+K or Ctrl+K, or from the sidebar, that jumps
 * to a page of the app or to any plan or doc. It uses the browser's modal dialog, which traps focus
 * and closes on Escape. Typing asks `/api/search` after a short pause, and a newer question
 * cancels an older one, so a slow answer never replaces a newer one. The palette needs a script;
 * without one the sidebar's search form goes to the search page.
 */

"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState, type ReactElement } from "react";

import { useHotkey } from "@/hooks/use-hotkey";
import { MAX_QUERY_LENGTH, parseQuery } from "@/lib/catalog/search";

import { paletteRows } from "./palette";
import { PaletteRow } from "./palette-row";
import { usePaletteSearch } from "./use-palette-search";

/** The event the sidebar sends to open the palette. */
export const OPEN_PALETTE = "planshelf:open-palette";

/**
 * Renders the palette. It is always in the page and closed until opened.
 * @returns The dialog.
 * @example
 * <CommandPalette />
 */
export const CommandPalette = (): ReactElement => {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const list = useId();
  const [query, setQuery] = useState("");
  const { found, clear } = usePaletteSearch(query);
  const [chosen, setChosen] = useState(0);

  const open = useCallback((): void => {
    if (dialog.current && !dialog.current.open) {
      dialog.current.showModal();
    }
    field.current?.select();
  }, []);

  // Cmd+K or Ctrl+K opens the palette, and closes it again on the same keys.
  const toggle = useCallback((): void => {
    if (dialog.current?.open) {
      dialog.current.close();
    } else {
      open();
    }
  }, [open]);
  useHotkey("k", toggle);

  useEffect(() => {
    window.addEventListener(OPEN_PALETTE, open);
    return () => window.removeEventListener(OPEN_PALETTE, open);
  }, [open]);

  const entries = found.state === "done" ? found.results : [];
  const rows = paletteRows(query, entries);
  const current = Math.min(chosen, Math.max(rows.length - 1, 0));

  /**
   * Closes the palette and goes to a page.
   * @param href - Where to go.
   */
  const go = (href: string): void => {
    dialog.current?.close();
    router.push(href);
  };

  /**
   * Moves the choice with the arrow keys and goes to it on Enter.
   * @param event - The key press.
   */
  const onKeyDown = (event: React.KeyboardEvent): void => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setChosen((current + step + rows.length) % Math.max(rows.length, 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const row = rows[current];
      if (row) {
        go(row.href);
      }
    }
  };

  return (
    <dialog
      ref={dialog}
      aria-label="Command palette"
      onClose={() => {
        setQuery("");
        clear();
        setChosen(0);
      }}
      onClick={(event) => {
        if (event.target === dialog.current) {
          dialog.current?.close();
        }
      }}
      className="m-0 mx-auto mt-[12vh] w-[min(36rem,92vw)] rounded-2xl border border-line bg-surface p-0 text-foreground shadow-card backdrop:bg-black/50 backdrop:backdrop-blur-sm"
    >
      <div onKeyDown={onKeyDown}>
        <input
          ref={field}
          type="search"
          role="combobox"
          aria-expanded="true"
          aria-controls={list}
          aria-activedescendant={rows[current] ? `${list}-${current}` : undefined}
          aria-label="Search plans and docs"
          placeholder="Search plans and docs, or jump to a page"
          maxLength={MAX_QUERY_LENGTH}
          autoComplete="off"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setChosen(0);
            if (parseQuery(event.target.value).length === 0) {
              clear();
            }
          }}
          className="w-full rounded-t-2xl border-b border-line bg-transparent px-4 py-4 text-base outline-none"
        />
        <ul
          id={list}
          role="listbox"
          aria-label="Results"
          className="max-h-[50vh] overflow-y-auto p-2"
        >
          {rows.map((row, index) => (
            <li
              key={row.key}
              id={`${list}-${index}`}
              role="option"
              aria-selected={index === current}
              onMouseMove={() => setChosen(index)}
              onClick={() => go(row.href)}
              className="flex cursor-pointer items-center rounded-lg px-3 py-2.5 text-sm aria-selected:bg-accent-soft aria-selected:text-foreground"
            >
              <PaletteRow content={row.content} />
            </li>
          ))}
        </ul>
        <p role="status" className="border-t border-line px-4 py-2.5 text-xs text-muted">
          {found.state === "loading" && "Searching..."}
          {found.state === "failed" && "The search failed. You can still open the search page."}
          {found.state === "done" && entries.length === 0 && "No plans or docs matched."}
          {found.state === "done" &&
            entries.length > 0 &&
            (found.total > entries.length
              ? `Showing ${entries.length} of ${found.total}.`
              : "Arrow keys to move, Enter to open, Esc to close.")}
          {found.state === "idle" && "Arrow keys to move, Enter to open, Esc to close."}
        </p>
      </div>
    </dialog>
  );
};
