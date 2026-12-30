/**
 * @file The floating bar across the top of the public home page: the name, and its links or, on a
 * narrow screen, the button that opens them.
 */

import type { ReactElement } from "react";

import { SIGN_IN_PATH } from "@/lib/auth/return-to";

import { REPOSITORY_URL, SETUP_GUIDE_URL } from "./links";
import { SiteMenu } from "./site-menu";
import { SiteName } from "./site-name";
import { BUTTON_FILLED } from "./styles";

/**
 * Renders the header.
 * @returns The header.
 */
export const SiteHeader = (): ReactElement => (
  <header className="absolute inset-x-0 top-4 z-10 mx-auto flex h-14 w-[calc(100%-2rem)] max-w-[48rem] items-center gap-4 rounded-full border border-white/8 bg-white/4 pr-2 pl-5">
    <SiteName />
    <nav
      aria-label="Planshelf"
      className="ml-auto flex items-center gap-6 text-sm text-[#9298a8] max-lg:hidden"
    >
      <a href="#features" className="hover:text-white">
        Features
      </a>
      <a href="#set-up" className="hover:text-white">
        Set up
      </a>
      <a href={REPOSITORY_URL} className="hover:text-white">
        GitHub
      </a>
      {/* A plain link rather than next/link, so nothing prefetches the sign-in route. */}
      <a href={SIGN_IN_PATH} className="hover:text-white">
        Sign in
      </a>
      <a href={SETUP_GUIDE_URL} className={`${BUTTON_FILLED} h-10 px-4`}>
        Set up your own
      </a>
    </nav>
    <SiteMenu />
  </header>
);
