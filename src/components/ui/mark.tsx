/**
 * @file The app's mark: three books on a shelf. The same drawing is in `docs/images/logo.svg` and in the
 * favicon.
 */

import type { ReactElement } from "react";

/**
 * Renders the mark. It is decoration, because the app's name is always written beside it.
 * @returns The drawing.
 * @example
 * <Mark />
 */
export const Mark = (): ReactElement => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 shrink-0">
    <rect x="3" y="4" width="4.5" height="14" rx="1" className="fill-accent" />
    <rect x="8.7" y="7" width="4.5" height="11" rx="1" className="fill-project-2" />
    <rect
      x="14.8"
      y="4.6"
      width="4.5"
      height="13.6"
      rx="1"
      transform="rotate(-12 17 12)"
      className="fill-project-3"
    />
    <rect x="2" y="19.5" width="20" height="2" rx="1" className="fill-foreground" />
  </svg>
);
