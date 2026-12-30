/**
 * @file The menu of the public home page on a narrow screen, where the header has no room for its
 * links. It is the browser's own popover, so it opens, closes and answers Escape without a script.
 * The script only closes it after a link to a part of the same page, which would otherwise leave
 * the menu over what was asked for.
 */

"use client";

import { useRef, type ReactElement } from "react";

import { SIGN_IN_PATH } from "@/lib/auth/return-to";

import { CHANGELOG_URL, REPOSITORY_URL, SETUP_GUIDE_URL } from "./links";
import { SiteName } from "./site-name";
import { BUTTON_FILLED, BUTTON_OUTLINE } from "./styles";

const MENU_ID = "site-menu";

const LINKS = [
  { label: "Features", href: "#features" },
  { label: "Set up", href: "#set-up" },
  { label: "GitHub", href: REPOSITORY_URL },
  { label: "Changelog", href: CHANGELOG_URL },
] as const;

/**
 * The menu's icon: two lines, or a cross.
 * @param props - The component's props.
 * @param props.path - The lines to draw.
 * @returns The drawing.
 */
const MenuIcon = ({ path }: { path: string }): ReactElement => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    className="size-6 fill-none stroke-current stroke-[1.8] [stroke-linecap:round]"
  >
    <path d={path} />
  </svg>
);

/**
 * Renders the button and the menu it opens.
 * @returns Both.
 */
export const SiteMenu = (): ReactElement => {
  const menu = useRef<HTMLDivElement>(null);
  return (
    <>
      <button
        type="button"
        popoverTarget={MENU_ID}
        aria-label="Menu"
        className="ml-auto p-2 text-white lg:hidden"
      >
        <MenuIcon path="M3 8h18M3 16h18" />
      </button>
      <div
        ref={menu}
        id={MENU_ID}
        popover="auto"
        aria-label="Menu"
        className="m-0 h-dvh max-h-none w-screen max-w-none flex-col overflow-y-auto border-0 bg-[#08090c] px-6 pb-8 text-white open:flex lg:hidden!"
      >
        <div className="flex h-22 shrink-0 items-center justify-between">
          <SiteName />
          <button
            type="button"
            popoverTarget={MENU_ID}
            popoverTargetAction="hide"
            aria-label="Close the menu"
            className="-mr-2 p-2"
          >
            <MenuIcon path="M5 5l14 14M19 5 5 19" />
          </button>
        </div>
        <nav aria-label="Planshelf" className="mt-3">
          {LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={() => menu.current?.hidePopover()}
              className="flex items-center justify-between border-t border-white/10 py-5 text-[1.75rem] font-semibold tracking-tight"
            >
              {link.label}
              {!link.href.startsWith("#") && (
                <span aria-hidden="true" className="text-xl font-normal text-[#5f677a]">
                  ↗
                </span>
              )}
            </a>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-2 pt-6 text-center">
          <a href={SETUP_GUIDE_URL} className={`${BUTTON_FILLED} h-13 text-lg`}>
            Set up your own
          </a>
          {/* A plain link rather than next/link, so nothing prefetches the sign-in route. */}
          <a href={SIGN_IN_PATH} className={`${BUTTON_OUTLINE} h-13 text-lg`}>
            Sign in
          </a>
          <p className="mt-2 text-xs text-[#9298a8]">
            Sign in is only for the accounts this copy has invited.
          </p>
        </div>
      </div>
    </>
  );
};
