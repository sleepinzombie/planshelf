/**
 * @file The public home page, which someone who is not signed in sees at `/`. Everything on it is
 * made up or public, and nothing in this folder may read GitHub, the session or the repository.
 */

import type { ReactElement } from "react";

import { ActivePlans } from "./active-plans";
import { EditingDemo } from "./editing-demo";
import { Hero } from "./hero";
import { HistoryDemo } from "./history-demo";
import { SearchDemo } from "./search-demo";
import { SetUp, SiteFooter } from "./set-up";
import { SiteHeader } from "./site-header";

/**
 * Renders the page.
 * @returns The header, the sections in order and the footer.
 * @example
 * <SitePage />
 */
export const SitePage = (): ReactElement => (
  <div className="site relative flex flex-1 flex-col overflow-x-clip bg-[#08090c]">
    <div aria-hidden="true" className="site-glow absolute inset-x-0 top-0 h-[64rem]" />
    <SiteHeader />
    <main className="relative flex flex-1 flex-col">
      <Hero />
      <div className="mx-auto mt-20 flex w-full max-w-[80rem] flex-col gap-2 px-4 lg:mt-28 lg:gap-3">
        <ActivePlans />
        <SearchDemo />
        <HistoryDemo />
        <EditingDemo />
      </div>
      <SetUp />
    </main>
    <SiteFooter />
  </div>
);
