/**
 * @file The two sides of the opening window, with a line between them. On a narrow screen the sides
 * stack and there is no line.
 */

import type { ReactElement, ReactNode } from "react";

/**
 * Renders the two sides.
 * @param props - The component's props.
 * @param props.left - The raw side.
 * @param props.right - The rendered side.
 * @returns The sides.
 * @example
 * <SplitView left={<Raw />} right={<Rendered />} />
 */
export const SplitView = ({ left, right }: { left: ReactNode; right: ReactNode }): ReactElement => (
  <div className="relative grid grid-cols-1 lg:h-[31rem] lg:grid-cols-2">
    <div className="min-w-0 overflow-hidden">{left}</div>
    <div className="min-w-0 overflow-hidden border-white/10 max-lg:border-t">{right}</div>
    <div
      aria-hidden="true"
      className="site-seam absolute inset-y-0 left-1/2 -ml-px w-0.5 max-lg:hidden"
    />
  </div>
);
