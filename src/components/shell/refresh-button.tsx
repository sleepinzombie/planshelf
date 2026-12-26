/**
 * @file The button at the right of the header that shows the repository as it is now. The server
 * reads the newest commit on every request, but an open page, the sidebar's counts and the pages
 * the browser keeps for Back and Forward stay as they were, so the button asks Next.js to render
 * the route again. That keeps the scroll position and whatever has been opened on the page.
 *
 * The pages with a form have no button. What has been typed there would stay, so it would not show
 * the newer text, and saving already refuses to write over a newer commit.
 */

"use client";

import { RefreshCw } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useTransition, type ReactElement } from "react";

import { Icon } from "@/components/ui/icon";
import { Tooltip } from "@/components/ui/tooltip/tooltip";

const FORM_PAGE = /^\/(?:edit|new)(?:\/|$)/;

/**
 * Renders the button.
 * @returns The button, or nothing on a page with a form.
 * @example
 * <RefreshButton />
 */
export const RefreshButton = (): ReactElement | null => {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  if (FORM_PAGE.test(pathname)) {
    return null;
  }
  const label = pending ? "Refreshing" : "Refresh";

  return (
    <div className="ml-auto">
      <Tooltip label={label} side="bottom">
        <button
          type="button"
          aria-label={label}
          aria-disabled={pending}
          onClick={() => {
            if (!pending) {
              startTransition(() => router.refresh());
            }
          }}
          className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-raised hover:text-foreground aria-disabled:opacity-60"
        >
          <Icon
            icon={RefreshCw}
            className={`size-4 ${pending ? "motion-safe:animate-spin" : ""}`}
          />
        </button>
      </Tooltip>
    </div>
  );
};
