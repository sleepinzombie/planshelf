/**
 * @file The account at the bottom of the sidebar: a button that shows who is signed in and opens a
 * menu with the colour scheme choice and Sign out. The menu is a native popover, so it is drawn in the
 * top layer where no box around the sidebar can clip it, and the browser closes it on Escape or a
 * click outside and gives focus back to the button. The scheme choices and Sign out are plain form
 * posts, so they work without a script.
 *
 * The account shows the user's GitHub profile picture, which the Content Security Policy allows
 * from GitHub's avatar host. The first letter of the login sits underneath it, so it shows when
 * there is no picture or the picture fails to load.
 */

"use client";

import { Check, ChevronsUpDown, LogOut, Monitor, Moon, Sun } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { useId, useRef, useState, type ReactElement } from "react";

import { useMediaQuery } from "@/hooks/use-media-query";
import { WIDE } from "./screen";
import { THEME_PATH, type ForcedTheme, type ThemeChoice } from "@/lib/preferences/theme";

import { Icon } from "@/components/ui/icon";
import { useSidebar } from "@/components/shell/sidebar/sidebar-context";
import { useTheme } from "./theme-provider";
import { Tooltip } from "@/components/ui/tooltip/tooltip";

/** The scheme choices, in the order they are listed. */
const CHOICES: readonly { choice: ThemeChoice; label: string; icon: LucideIcon }[] = [
  { choice: "system", label: "System", icon: Monitor },
  { choice: "light", label: "Light", icon: Sun },
  { choice: "dark", label: "Dark", icon: Moon },
];

/** How far the menu sits from the button, in pixels. */
const GAP = 8;

/** The menu's width, which is `w-64`, used to keep it inside the window. */
const MENU_WIDTH = 256;

const ITEM =
  "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-raised";

/**
 * Renders the account button and its menu.
 * @param props - The component's props.
 * @param props.login - The signed-in user's GitHub login.
 * @param props.avatarUrl - The address of the user's profile picture, when there is one.
 * @param props.theme - The colour scheme the server read, used when no provider is above.
 * @returns The button and the menu.
 * @example
 * <AccountMenu login="example-user" avatarUrl="https://avatars.githubusercontent.com/u/1" theme="dark" />
 */
export const AccountMenu = ({
  login,
  avatarUrl,
  theme,
}: {
  login: string;
  avatarUrl?: string;
  theme: ForcedTheme | undefined;
}): ReactElement => {
  const id = useId();
  const menu = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const { collapsed } = useSidebar();
  const wide = useMediaQuery(WIDE);
  const pathname = usePathname() ?? "/";
  const query = useSearchParams()?.toString() ?? "";
  const returnTo = query ? `${pathname}?${query}` : pathname;
  const live = useTheme();
  const current: ThemeChoice = (live ? live.theme : theme) ?? "system";
  const initial = [...login][0] ?? "?";
  const [failed, setFailed] = useState(false);

  /**
   * Places the menu against the window, above the button, or beside it when the sidebar is a rail,
   * and moves focus into it. The styles are set from script, which the Content Security Policy
   * allows. It only blocks a style attribute in the markup the server sends.
   * @param event - The popover's toggle event.
   */
  const onToggle = (event: React.ToggleEvent<HTMLDivElement>): void => {
    const popover = menu.current;
    const trigger = button.current;
    if (event.newState !== "open" || !popover || !trigger) {
      return;
    }
    const box = trigger.getBoundingClientRect();
    const rail = collapsed && wide;
    // Beside the rail, the menu starts at the sidebar's edge, not the button's, so it clears the border.
    const edge = trigger.closest("aside")?.getBoundingClientRect().right ?? box.right;
    const left = rail ? edge + GAP : box.left;
    popover.style.left = `${Math.max(GAP, Math.min(left, window.innerWidth - MENU_WIDTH - GAP))}px`;
    popover.style.bottom = `${window.innerHeight - (rail ? box.bottom : box.top - GAP)}px`;
    popover.querySelector<HTMLElement>("[aria-current='true']")?.focus();
  };

  return (
    <>
      <Tooltip label={login} disabled={!collapsed}>
        <button
          ref={button}
          type="button"
          popoverTarget={id}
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
      <div
        ref={menu}
        id={id}
        popover="auto"
        aria-label="Account"
        onToggle={onToggle}
        className="inset-auto m-0 w-64 max-w-[calc(100vw-1rem)] rounded-xl border border-line bg-surface p-1.5 text-sm text-foreground shadow-card"
      >
        <p className="truncate px-2.5 pt-1.5 pb-1 font-medium">{login}</p>
        <p className="px-2.5 pb-1 text-xs tracking-wider text-muted uppercase">Theme</p>
        <div role="group" aria-label="Theme" className="flex flex-col">
          {CHOICES.map(({ choice, label, icon }) => (
            <form
              key={choice}
              method="post"
              action={THEME_PATH}
              onSubmit={(event) => {
                if (live) {
                  event.preventDefault();
                  live.setTheme(choice);
                  menu.current?.hidePopover();
                }
              }}
            >
              <input type="hidden" name="theme" value={choice} />
              <input type="hidden" name="returnTo" value={returnTo} />
              <button
                type="submit"
                aria-current={choice === current ? "true" : undefined}
                className={`${ITEM} aria-[current=true]:font-medium aria-[current=true]:text-accent`}
              >
                <Icon icon={icon} />
                {label}
                {choice === current && <Icon icon={Check} className="ml-auto" />}
              </button>
            </form>
          ))}
        </div>
        <hr className="my-1.5 border-line" />
        <form method="post" action="/auth/logout">
          <button type="submit" className={`${ITEM} text-muted hover:text-foreground`}>
            <Icon icon={LogOut} />
            Sign out
          </button>
        </form>
      </div>
    </>
  );
};
