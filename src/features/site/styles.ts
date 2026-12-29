/**
 * @file The classes the public home page's parts share. They are its own, so that nothing about
 * the page has to change how the app's buttons look.
 */

const PILL =
  "inline-block rounded-full font-semibold whitespace-nowrap transition-opacity hover:opacity-85";

/** The main action: setting up your own copy. */
export const BUTTON_FILLED = `${PILL} bg-foreground text-surface`;

/** A second action beside the main one. */
export const BUTTON_OUTLINE = `${PILL} text-foreground ring-1 ring-muted/40 ring-inset`;

/** Headings in the page's display face. */
export const DISPLAY =
  "font-(family-name:--font-red-hat-display) font-extrabold tracking-[-0.04em]";

/** The raw side: a dark ground with the file's text in a mono face. */
export const RAW = "bg-[#0f1218] font-(family-name:--font-red-hat-mono) text-[#9aa3b5]";
