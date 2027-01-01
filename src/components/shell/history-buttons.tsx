/**
 * @file The Back and Forward buttons at the left of the header. Back goes to the page before this one
 * in the reader's history, like the browser's own button. When the reader has no earlier page of
 * the app, such as after opening a link to a document, it goes to the page one step up instead, so it
 * never leaves the app. Without a script it is a plain link to that page. Forward follows the
 * history, and is disabled when there is nothing to go forward to.
 *
 * Whether there is history to go back or forward through comes from the browser's Navigation API,
 * which only lists pages of this app. A browser without it always gets the page one step up, and
 * no Forward.
 */

"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSyncExternalStore, type MouseEvent, type ReactElement } from "react";

import { parentOf } from "@/lib/navigation/breadcrumbs";

import { Icon } from "@/components/ui/icon";
import { Tooltip } from "@/components/ui/tooltip/tooltip";

/** The part of the Navigation API that is used, which not every browser has. */
type NavigationApi = {
  canGoBack: boolean;
  canGoForward: boolean;
  addEventListener: (type: "currententrychange", listener: () => void) => void;
  removeEventListener: (type: "currententrychange", listener: () => void) => void;
};

const BACK = 1;
const FORWARD = 2;

const BUTTON =
  "flex size-8 items-center justify-center rounded-full border border-line text-muted transition-colors hover:bg-raised hover:text-foreground aria-disabled:pointer-events-none aria-disabled:opacity-40";

/**
 * Reads the browser's Navigation API, if it has one.
 * @returns The API, or undefined.
 */
const navigationApi = (): NavigationApi | undefined =>
  (window as unknown as { navigation?: NavigationApi }).navigation;

/**
 * Listens for the reader moving through the history. Next.js writes to the history from inside an
 * insertion effect, and the Navigation API reports that write at once, so telling React then would
 * schedule an update while the effect is still running. The change is passed on a moment later,
 * which is safe because the snapshot is read live and cannot go stale.
 * @param notify - Called when the current entry changes.
 * @returns A function that stops listening.
 */
export const subscribe = (notify: () => void): (() => void) => {
  const api = navigationApi();
  let listening = true;
  /** Passes the change on once the code that caused it has finished. */
  const onChange = (): void => {
    queueMicrotask(() => {
      if (listening) {
        notify();
      }
    });
  };
  api?.addEventListener("currententrychange", onChange);
  return () => {
    listening = false;
    api?.removeEventListener("currententrychange", onChange);
  };
};

/**
 * Reads whether there is history behind and ahead, as two bits in one number so the value is
 * stable between reads.
 * @returns The bits for back and forward.
 */
const snapshot = (): number => {
  const api = navigationApi();
  return (api?.canGoBack ? BACK : 0) | (api?.canGoForward ? FORWARD : 0);
};

/**
 * What the server renders: no history, because only the browser knows it.
 * @returns Zero.
 */
const noHistory = (): number => 0;

/**
 * Renders the two buttons.
 * @returns The buttons.
 * @example
 * <HistoryButtons />
 */
export const HistoryButtons = (): ReactElement => {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const history = useSyncExternalStore(subscribe, snapshot, noHistory);
  const parent = parentOf(pathname);
  const hasBack = (history & BACK) !== 0;
  const backLabel = hasBack || !parent ? "Back" : `Back to ${parent.label}`;

  /**
   * Goes back through the history when there is some, and otherwise lets the link go to the page one
   * step up. A click with a modifier key is left to the browser, so it can open a new tab.
   * @param event - The click.
   */
  const goBack = (event: MouseEvent<HTMLAnchorElement>): void => {
    const plain =
      event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
    if (plain && navigationApi()?.canGoBack) {
      event.preventDefault();
      router.back();
    }
  };

  return (
    <div className="flex items-center gap-1">
      <Tooltip label={backLabel} side="bottom">
        {parent || hasBack ? (
          <Link
            prefetch={false}
            href={parent?.href ?? pathname}
            aria-label={backLabel}
            onClick={goBack}
            className={BUTTON}
          >
            <Icon icon={ArrowLeft} className="size-4.5" />
          </Link>
        ) : (
          <button type="button" aria-label="Back" aria-disabled="true" className={BUTTON}>
            <Icon icon={ArrowLeft} className="size-4.5" />
          </button>
        )}
      </Tooltip>
      <span className="hidden sm:contents">
        <Tooltip label="Forward" side="bottom" disabled={(history & FORWARD) === 0}>
          <button
            type="button"
            aria-label="Forward"
            aria-disabled={(history & FORWARD) === 0}
            onClick={() => {
              if (navigationApi()?.canGoForward) {
                router.forward();
              }
            }}
            className={BUTTON}
          >
            <Icon icon={ArrowRight} className="size-4.5" />
          </button>
        </Tooltip>
      </span>
    </div>
  );
};
