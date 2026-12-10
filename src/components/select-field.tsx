/**
 * @file A drop-down with its own arrow. The browser's arrow sits hard against the edge of the box and
 * looks different in every browser, so it is turned off and a chevron is drawn inside the padding.
 * The chevron is an inline SVG, because the Content Security Policy does not allow a `data:` image.
 */

import type { ComponentPropsWithoutRef, ReactElement } from "react";

import { FIELD } from "./form-styles";

/**
 * Renders the drop-down.
 * @param props - The props of a `select` element.
 * @param props.className - Extra classes for the `select`, such as its width.
 * @param props.children - The options.
 * @returns The drop-down with its arrow.
 * @example
 * <SelectField name="project" defaultValue="">{options}</SelectField>
 */
export const SelectField = ({
  className = "",
  children,
  ...props
}: ComponentPropsWithoutRef<"select">): ReactElement => (
  <span className="relative block">
    <select {...props} className={`${FIELD} w-full appearance-none pr-9 ${className}`}>
      {children}
    </select>
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m4 6 4 4 4-4" />
    </svg>
  </span>
);
