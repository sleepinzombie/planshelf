/**
 * @file The mark and the name on the public home page's dark ground.
 */

import type { ReactElement } from "react";

import { Mark } from "@/components/ui/mark";

/**
 * Renders them.
 * @returns The mark, with its shelf drawn in white, and the name.
 */
export const SiteName = (): ReactElement => (
  <span className="flex items-center gap-2.5 text-[17px] font-semibold tracking-tight text-white [--foreground:white]">
    <Mark />
    Planshelf
  </span>
);
