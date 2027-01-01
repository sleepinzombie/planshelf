/**
 * @file The account at the bottom of the sidebar: a button that shows who is signed in and opens a
 * menu with the colour scheme choice, links to Settings and the changelog, and Sign out. The menu is a native popover, so it is drawn in the
 * top layer where no box around the sidebar can clip it, and the browser closes it on Escape or a
 * click outside and gives focus back to the button. The scheme choices and Sign out are plain form
 * posts, so they work without a script.
 *
 * The button is in `account-button.tsx`, and where the menu goes is worked out in `menu-placement.ts`.
 */

"use client";

import { useId, useRef, type ReactElement } from "react";
import { useMediaQuery } from "@altalyst/hookify";

import { useSidebar } from "@/components/shell/sidebar/sidebar-context";
import type { ForcedTheme, ThemeChoice } from "@/lib/preferences/theme";

import { AccountButton } from "./account-button";
import { placeMenu } from "./menu-placement";
import { WIDE } from "./screen";
import { AccountItems } from "./account-items";
import { useTheme } from "./theme-provider";

/**
 * Renders the account button and its menu.
 * @param props - The component's props.
 * @param props.login - The signed-in user's GitHub login.
 * @param props.avatarUrl - The address of the user's profile picture, when there is one.
 * @param props.theme - The colour scheme the server read, used when no provider is above.
 * @param props.version - The app's version.
 * @returns The button and the menu.
 * @example
 * <AccountMenu login="example-user" theme="dark" version="1.2.3" />
 */
export const AccountMenu = ({
  login,
  avatarUrl,
  theme,
  version,
}: {
  login: string;
  avatarUrl?: string;
  theme: ForcedTheme | undefined;
  version?: string;
}): ReactElement => {
  const id = useId();
  const menu = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const { collapsed } = useSidebar();
  const wide = useMediaQuery(WIDE);
  const live = useTheme();
  const current: ThemeChoice = (live ? live.theme : theme) ?? "system";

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
    const edge = trigger.closest("aside")?.getBoundingClientRect().right ?? box.right;
    const { left, bottom } = placeMenu({
      box,
      edge,
      rail: collapsed && wide,
      window: { width: window.innerWidth, height: window.innerHeight },
    });
    popover.style.left = `${left}px`;
    popover.style.bottom = `${bottom}px`;
    popover.querySelector<HTMLElement>("[aria-current='true']")?.focus();
  };

  return (
    <>
      <AccountButton
        login={login}
        avatarUrl={avatarUrl}
        popoverId={id}
        collapsed={collapsed}
        buttonRef={button}
      />
      <div
        ref={menu}
        id={id}
        popover="auto"
        aria-label="Account"
        onToggle={onToggle}
        className="inset-auto m-0 w-64 max-w-[calc(100vw-1rem)] rounded-2xl border border-line bg-surface p-1.5 text-sm text-foreground shadow-float"
      >
        <AccountItems
          login={login}
          current={current}
          version={version}
          onLeave={() => menu.current?.hidePopover()}
        />
      </div>
    </>
  );
};
