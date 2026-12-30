/**
 * @file The picture shown when the public home page's address is shared: its name, its headline and
 * the top of its opening window, made from the page's own parts.
 */

import type { ReactElement } from "react";

import { CompareWindow } from "@/features/site/compare-window";
import { SiteName } from "@/features/site/site-name";
import { DISPLAY } from "@/features/site/styles";

/**
 * Renders the picture at the size link previews expect.
 * @returns The card, 1200 by 630 pixels.
 */
export const ShareCard = (): ReactElement => (
  <div className="site relative h-[630px] w-[1200px] overflow-hidden bg-[#08090c] text-[#f4f5f8]">
    <div aria-hidden="true" className="site-glow absolute inset-x-0 -top-40 h-[60rem]" />
    <div className="relative flex flex-col items-center px-16 pt-12 text-center">
      <SiteName />
      <p className={`${DISPLAY} mt-7 text-[62px] leading-[1.08] text-white`}>
        <span className="block">Your plans are Markdown.</span>
        <span className="site-gradient-text mx-auto block w-fit pb-2">
          They needn&apos;t read like it.
        </span>
      </p>
      <div className="mt-8 w-full">
        <CompareWindow />
      </div>
    </div>
  </div>
);
