/**
 * @file What the refresh button looks like: its icon, which spins while the page is being fetched,
 * and the dot that says there is something newer.
 */

import { RefreshCw } from "lucide-react";
import type { ReactElement } from "react";

import { Icon } from "@/components/ui/icon";
import { Tooltip } from "@/components/ui/tooltip/tooltip";

/**
 * Says what the button is called in each state.
 * @param pending - Whether the page is being fetched.
 * @param marked - Whether there is something newer.
 * @returns The name.
 */
const labelFor = (pending: boolean, marked: boolean): string => {
  if (pending) {
    return "Refreshing";
  }
  return marked ? "Refresh, there are new changes" : "Refresh";
};

/**
 * Renders the button.
 * @param props - The component's props.
 * @param props.pending - Whether the page is being fetched, when a press does nothing.
 * @param props.marked - Whether to show the dot.
 * @param props.onRefresh - Called when the button is pressed.
 * @returns The button.
 * @example
 * <RefreshControl pending={false} marked onRefresh={refresh} />
 */
export const RefreshControl = ({
  pending,
  marked,
  onRefresh,
}: {
  pending: boolean;
  marked: boolean;
  onRefresh: () => void;
}): ReactElement => {
  const label = labelFor(pending, marked);
  return (
    <div className="ml-auto">
      <Tooltip label={label} side="bottom">
        <button
          type="button"
          aria-label={label}
          aria-disabled={pending}
          onClick={() => {
            if (!pending) {
              onRefresh();
            }
          }}
          className="relative flex size-8 items-center justify-center rounded-full border border-line text-muted transition-colors hover:bg-raised hover:text-foreground aria-disabled:opacity-60"
        >
          <Icon
            icon={RefreshCw}
            className={`size-4 ${pending ? "motion-safe:animate-spin" : ""}`}
          />
          {marked && !pending && (
            <span
              data-new-changes
              aria-hidden="true"
              className="absolute top-1 right-1 size-2 rounded-full bg-accent"
            />
          )}
        </button>
      </Tooltip>
    </div>
  );
};
