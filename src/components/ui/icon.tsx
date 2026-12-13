/**
 * @file The one place icons get their look: a size, a stroke width and no meaning for a screen
 * reader, because every icon in the app sits next to a text label or inside a button that has one.
 * Icons come from `lucide-react`, which draws inline SVG, so the Content Security Policy is not
 * involved. Each icon is imported by name where it is used, so only those are shipped.
 */

import type { LucideIcon } from "lucide-react";
import type { ReactElement } from "react";

/**
 * Renders an icon in the app's style.
 * @param props - The component's props.
 * @param props.icon - The icon, imported by name from `lucide-react`.
 * @param props.className - Its size and colour classes. Four units square by default, and it
 * takes the colour of the text around it.
 * @returns The icon.
 * @example
 * <Icon icon={Search} className="size-5" />
 */
export const Icon = ({
  icon: Glyph,
  className = "size-4",
}: {
  icon: LucideIcon;
  className?: string;
}): ReactElement => (
  <Glyph
    aria-hidden="true"
    focusable="false"
    strokeWidth={1.75}
    className={`shrink-0 ${className}`}
  />
);
