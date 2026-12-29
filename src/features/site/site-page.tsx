/**
 * @file The public home page, which someone who is not signed in sees at `/`. Everything on it is
 * made up or public, and nothing in this folder may read GitHub, the session or the repository.
 */

import type { ReactElement } from "react";

import { Hero } from "./hero";
import { SiteHeader } from "./site-header";

/**
 * Renders the page.
 * @returns The header and the sections in order.
 * @example
 * <SitePage />
 */
export const SitePage = (): ReactElement => (
  <>
    <SiteHeader />
    <main className="flex flex-1 flex-col">
      <Hero />
    </main>
  </>
);
