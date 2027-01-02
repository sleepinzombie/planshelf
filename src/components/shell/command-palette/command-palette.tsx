/**
 * @file The command palette: a dialog opened with Cmd+K or Ctrl+K, or from the sidebar, that jumps
 * to a page of the app or to any plan or doc. It uses the browser's modal dialog, which traps focus
 * and closes on Escape. Typing asks `/api/search` after a short pause, and a newer question
 * cancels an older one, so a slow answer never replaces a newer one. The palette needs a script;
 * without one the sidebar's search form goes to the search page.
 */

"use client";

import { Search } from "lucide-react";
import { useId, useState, type ReactElement } from "react";

import { Icon } from "@/components/ui/icon";
import { MAX_QUERY_LENGTH, parseQuery } from "@/lib/catalog/search";

import { paletteRows } from "./palette";
import { clampChoice, moveChoice, statusLine } from "./palette-state";
import { PaletteList } from "./palette-list";
import { usePaletteDialog } from "./use-palette-dialog";
import { usePaletteSearch } from "./use-palette-search";

/**
 * Renders the palette. It is always in the page and closed until opened.
 * @returns The dialog.
 * @example
 * <CommandPalette />
 */
export const CommandPalette = (): ReactElement => {
  const { dialog, field, go, close } = usePaletteDialog();
  const list = useId();
  const [query, setQuery] = useState("");
  const { found, clear } = usePaletteSearch(query);
  const [chosen, setChosen] = useState(0);

  const entries = found.state === "done" ? found.results : [];
  const rows = paletteRows(query, entries);
  const current = clampChoice(chosen, rows.length);

  /**
   * Moves the choice with the arrow keys and goes to it on Enter.
   * @param event - The key press.
   */
  const onKeyDown = (event: React.KeyboardEvent): void => {
    const moved = moveChoice(event.key, current, rows.length);
    if (moved !== null) {
      event.preventDefault();
      setChosen(moved);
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
          close();
        }
      }}
      className="m-0 mx-auto mt-[12vh] w-[min(41rem,92vw)] overflow-hidden rounded-3xl border border-line bg-surface p-0 text-foreground shadow-float backdrop:bg-black/40 backdrop:backdrop-blur-sm"
    >
      <div onKeyDown={onKeyDown}>
        <div className="flex items-center gap-3 border-b border-line pl-5">
          <Icon icon={Search} className="size-4.5 shrink-0 text-muted" />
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
            className="min-w-0 flex-1 bg-transparent py-4 pr-5 text-base outline-none!"
          />
        </div>
        <PaletteList
          id={list}
          rows={rows}
          terms={parseQuery(query)}
          current={current}
          onChoose={setChosen}
          onGo={go}
        />
        <p role="status" className="border-t border-line px-5 py-2.5 text-xs text-muted">
          {statusLine(found, entries.length)}
        </p>
      </div>
    </dialog>
  );
};
