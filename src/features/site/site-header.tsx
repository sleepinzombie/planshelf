/**
 * @file The bar across the top of the public home page. On a wide screen it lies over both sides
 * of the page, and on a narrow one over the dark band alone, so its colours follow what is under it.
 */

import type { ReactElement } from "react";

import { Mark } from "@/components/ui/mark";
import { SIGN_IN_PATH } from "@/lib/auth/return-to";

import { REPOSITORY_URL, SETUP_GUIDE_URL } from "./links";
import { SiteMenu } from "./site-menu";
import { BUTTON_FILLED } from "./styles";

/**
 * Renders the header: the name, and the links or the button that opens them.
 * @returns The header.
 */
export const SiteHeader = (): ReactElement => (
  <header className="absolute inset-x-0 top-0 z-10 flex h-22 items-center gap-4 px-6 text-sm font-medium text-white lg:px-14 lg:text-base">
    {/* The mark's shelf is drawn in the text colour, which has to be white on the dark side. */}
    <span className="mr-auto flex items-center gap-2.5 font-(family-name:--font-red-hat-display) text-xl font-bold tracking-tight [--foreground:white]">
      <Mark />
      Planshelf
    </span>
    <nav
      aria-label="Planshelf"
      className="flex items-center gap-5 text-sm text-foreground max-lg:hidden xl:gap-8 xl:text-base"
    >
      <a href="#features" className="hover:underline">
        Features
      </a>
      <a href="#set-up" className="hover:underline">
        Set up
      </a>
      <a href={REPOSITORY_URL} className="hover:underline">
        GitHub
      </a>
      {/* A plain link rather than next/link, so nothing prefetches the sign-in route. */}
      <a href={SIGN_IN_PATH} className="hover:underline">
        Sign in
      </a>
      <a href={SETUP_GUIDE_URL} className={`${BUTTON_FILLED} px-4 py-2`}>
        Set up your own
      </a>
    </nav>
    <SiteMenu />
  </header>
);
