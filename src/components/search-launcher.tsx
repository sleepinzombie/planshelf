/**
 * @file The search field at the top of the sidebar, which is a single button when the sidebar is a rail of icons. It is a plain search form that goes to the search
 * page, so it works without a script. When a script runs, focusing the field opens the command
 * palette instead, which is also how a phone gets to it, and a Cmd+K hint is shown.
 */

"use client";

import { Search } from "lucide-react";
import { useSyncExternalStore, type ReactElement } from "react";

import { MAX_QUERY_LENGTH } from "@/lib/plans/search";

import { OPEN_PALETTE } from "./command-palette";
import { Icon } from "./icon";
import { Tooltip } from "./tooltip";

/**
 * Subscribes to nothing. It only lets a value differ between the server and the browser.
 * @returns A function that unsubscribes, which does nothing.
 */
const subscribe = (): (() => void) => () => undefined;

/**
 * Renders the field.
 * @returns The search form.
 * @example
 * <SearchLauncher />
 */
export const SearchLauncher = (): ReactElement => {
  const scripted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return (
    <>
      {scripted && (
        <Tooltip label="Search">
          <button
            type="button"
            aria-label="Search"
            onClick={() => window.dispatchEvent(new Event(OPEN_PALETTE))}
            className="hidden size-10 items-center justify-center rounded-lg border border-line bg-surface text-muted transition-colors hover:text-foreground lg:group-data-[collapsed=true]/side:flex"
          >
            <Icon icon={Search} className="size-4" />
          </button>
        </Tooltip>
      )}
      <form
        method="get"
        action="/search"
        role="search"
        className="relative lg:group-data-[collapsed=true]/side:hidden"
      >
        <Icon
          icon={Search}
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
        />
        <input
          type="search"
          name="q"
          maxLength={MAX_QUERY_LENGTH}
          aria-label="Search titles and content"
          aria-keyshortcuts="Control+K Meta+K"
          placeholder="Search"
          onFocus={(event) => {
            event.currentTarget.blur();
            window.dispatchEvent(new Event(OPEN_PALETTE));
          }}
          className="w-full rounded-lg border border-line bg-surface py-2 pr-3 pl-9 text-base sm:text-sm"
        />
        {scripted && (
          <kbd
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 rounded border border-line bg-raised px-1.5 py-0.5 text-[11px] text-muted sm:block"
          >
            ⌘K
          </kbd>
        )}
      </form>
    </>
  );
};
