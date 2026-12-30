/**
 * @file The opening section of the public home page: a plan as raw Markdown on one side, and what
 * Planshelf is on the other.
 */

import type { ReactElement } from "react";

import { REPOSITORY_URL, SETUP_GUIDE_URL } from "./links";
import { RawText } from "./raw-text";
import { BUTTON_FILLED, BUTTON_OUTLINE, DISPLAY } from "./styles";

/**
 * Renders the opening section.
 * @returns The two sides, which stack on a narrow screen.
 */
export const Hero = (): ReactElement => (
  <section className="grid grid-cols-1 lg:min-h-[min(100svh,54.75rem)] lg:grid-cols-2">
    <RawText />
    <div className="bg-surface px-6 pt-12 pb-16 lg:pt-48 lg:pr-16 lg:pb-24 lg:pl-18">
      <h1 className={`${DISPLAY} text-[clamp(3rem,6vw,5.5rem)] leading-[0.98] text-balance`}>
        {/* The first half of the sentence is drawn on the raw side, which is not read out. */}
        <span className="sr-only">Your plans are Markdown in a repo. </span>
        They don&apos;t have to read like it.
      </h1>
      <p className="mt-8 max-w-[33rem] text-lg text-muted lg:text-xl">
        Planshelf turns a GitHub repository of plans and docs into a place you can browse, search
        and read. The files stay where they are.
      </p>
      <p className="mt-9 flex gap-2 text-center max-sm:flex-col">
        <a href={SETUP_GUIDE_URL} className={`${BUTTON_FILLED} px-6 py-4 text-lg leading-tight`}>
          Set up your own
        </a>
        <a href={REPOSITORY_URL} className={`${BUTTON_OUTLINE} px-6 py-4 text-lg leading-tight`}>
          Read the code
        </a>
      </p>
      <p className="mt-5 text-sm text-muted">
        Sign in is only for the accounts this copy has invited.
      </p>
    </div>
  </section>
);
