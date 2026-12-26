/**
 * @file The button that opens the account menu: the user's profile picture, with the first letter of
 * the login underneath it for when there is no picture or it fails to load, and the login beside it.
 * The Content Security Policy allows the picture from GitHub's avatar host.
 */

"use client";

import { ChevronsUpDown } from "lucide-react";
import { useState, type ReactElement, type RefObject } from "react";

import { Icon } from "@/components/ui/icon";
import { Tooltip } from "@/components/ui/tooltip/tooltip";

/**
 * Renders the button.
 * @param props - The component's props.
 * @param props.login - The signed-in user's GitHub login.
 * @param props.avatarUrl - The address of the user's profile picture, when there is one.
 * @param props.popoverId - The id of the menu the button opens.
 * @param props.collapsed - Whether the sidebar is a rail, where the login is shown as a tooltip.
 * @param props.buttonRef - Where to keep the button, so the menu can be placed against it.
 * @returns The button.
 * @example
 * <AccountButton login="example-user" popoverId="menu" collapsed={false} buttonRef={ref} />
 */
export const AccountButton = ({
  login,
  avatarUrl,
  popoverId,
  collapsed,
  buttonRef,
}: {
  login: string;
  avatarUrl?: string;
  popoverId: string;
  collapsed: boolean;
  buttonRef: RefObject<HTMLButtonElement | null>;
}): ReactElement => {
  const initial = [...login][0] ?? "?";
  const [failed, setFailed] = useState(false);
  return (
    <Tooltip label={login} disabled={!collapsed}>
      <button
        ref={buttonRef}
        type="button"
        popoverTarget={popoverId}
        className="flex w-full items-center gap-2.5 rounded-xl border border-line bg-surface p-2 text-left text-sm transition-colors hover:bg-raised lg:group-data-[collapsed=true]/side:justify-center lg:group-data-[collapsed=true]/side:border-0 lg:group-data-[collapsed=true]/side:bg-transparent lg:group-data-[collapsed=true]/side:p-0"
      >
        <span
          aria-hidden="true"
          className="relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent-soft font-semibold text-accent uppercase lg:group-data-[collapsed=true]/side:size-10"
        >
          {initial}
          {avatarUrl && !failed && (
            // The picture comes straight from GitHub's avatar host, so the image optimiser has nothing to add.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setFailed(true)}
              className="absolute inset-0 size-full object-cover"
            />
          )}
        </span>
        <span className="min-w-0 flex-1 truncate font-medium lg:group-data-[collapsed=true]/side:sr-only">
          {login}
        </span>
        <Icon
          icon={ChevronsUpDown}
          className="text-muted lg:group-data-[collapsed=true]/side:hidden"
        />
      </button>
    </Tooltip>
  );
};
