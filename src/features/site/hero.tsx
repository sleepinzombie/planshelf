/**
 * @file The opening section of the public home page: what Planshelf is, and a plan before and after.
 */

import type { ReactElement } from "react";

import { CompareWindow } from "./compare-window";
import { REPOSITORY_URL, SETUP_GUIDE_URL } from "./links";
import { BUTTON_FILLED, BUTTON_OUTLINE, DISPLAY, QUIET } from "./styles";

/**
 * Renders the opening section.
 * @returns The section.
 */
export const Hero = (): ReactElement => (
  <section className="mx-auto w-full max-w-[80rem] px-4 pt-32 text-center lg:pt-36">
    <p
      className={`${QUIET} mx-auto inline-flex items-center gap-2.5 rounded-full border border-white/8 bg-white/4 px-3.5 py-1.5 text-xs`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-[#3ecf80]" />
      Open source under the MIT licence
    </p>
    <h1 className={`${DISPLAY} mt-8 text-[clamp(2.5rem,5.6vw,4.875rem)] leading-[1.04] text-white`}>
      <span className="block">Your plans are Markdown.</span>
      {/* Only as wide as its words, so the gradient ends where they do. */}
      <span className="site-gradient-text mx-auto block w-fit pb-2">
        They needn&apos;t read like it.
      </span>
    </h1>
    <p className={`${QUIET} mx-auto mt-5 max-w-[40rem] text-lg lg:text-xl`}>
      Planshelf turns a GitHub repository of plans and docs into a place you can browse, search and
      read. The files stay where they are.
    </p>
    <p className="mt-8 flex justify-center gap-2.5 max-sm:flex-col">
      <a href={SETUP_GUIDE_URL} className={`${BUTTON_FILLED} h-12 px-6`}>
        Set up your own <span aria-hidden="true">→</span>
      </a>
      <a href={REPOSITORY_URL} className={`${BUTTON_OUTLINE} h-12 px-6`}>
        Read the code
      </a>
    </p>
    <p className={`${QUIET} mt-4 text-xs`}>
      Sign in is only for the accounts this copy has invited.
    </p>
    <div className="mt-14">
      <CompareWindow />
    </div>
  </section>
);
