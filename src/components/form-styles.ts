/**
 * @file The classes that fields and buttons share across pages, so a form looks the same wherever it
 * is. Fields are 16px on a phone, so a browser does not zoom into them.
 */

/** A text field or a drop-down. */
export const FIELD =
  "rounded-lg border border-line bg-surface px-3 py-2 text-base text-foreground sm:py-1.5 sm:text-sm";

/** A button that does the main thing on its page. */
export const BUTTON_PRIMARY =
  "rounded-lg bg-accent px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90 sm:py-1.5";

/** A button that does something less important, or a link shaped like one. */
export const BUTTON =
  "rounded-lg border border-line bg-surface px-4 py-2 text-sm transition-colors hover:bg-raised sm:py-1.5";
