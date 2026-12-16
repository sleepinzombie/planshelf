/**
 * @file A thin progress bar in the look of the app's other bars: a rounded track with an accent
 * fill, drawn in SVG because the Content Security Policy does not allow the inline styles a
 * filled `div` would need. When the progress is not known it shows a segment that moves along the
 * track, which stays still for people who ask for less motion. The browser's own `progress`
 * element is left alone because it cannot be given this look in every colour scheme.
 */

import type { ReactElement } from "react";

/** How wide the moving segment is, out of 100. It has to match the keyframes in `globals.css`. */
const SEGMENT = 35;

/**
 * Renders the bar.
 * @param props - The component's props.
 * @param props.value - How far along the work is, from 0 to 1, or null when that is not known.
 * @param props.label - What the bar is about, for people who cannot see it.
 * @param props.className - The bar's width and any other layout classes.
 * @returns The bar.
 * @example
 * <ProgressBar value={0.4} label="Tasks done" className="w-20" />
 * <ProgressBar value={null} label="Downloading the model" className="w-32" />
 */
export const ProgressBar = ({
  value,
  label,
  className = "w-32",
}: {
  value: number | null;
  label: string;
  className?: string;
}): ReactElement => (
  <svg
    role="progressbar"
    aria-label={label}
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={value === null ? undefined : Math.round(Math.min(1, Math.max(0, value)) * 100)}
    viewBox="0 0 100 8"
    preserveAspectRatio="none"
    className={`h-1.5 shrink-0 overflow-hidden rounded-full bg-raised ${className}`}
  >
    {value === null ? (
      <rect
        width={SEGMENT}
        height="8"
        className="animate-indeterminate fill-accent motion-reduce:animate-none"
      />
    ) : (
      <rect width={Math.min(1, Math.max(0, value)) * 100} height="8" className="fill-accent" />
    )}
  </svg>
);
