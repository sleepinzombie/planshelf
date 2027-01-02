/**
 * @file The classes that cards, headings, fields and buttons share across pages, so a form looks
 * the same wherever it is. Fields are 16px on a phone, so a browser does not zoom into them.
 */

/** The title of a page. */
export const PAGE_TITLE =
  "text-3xl leading-[1.12] font-semibold tracking-[-0.04em] text-pretty sm:text-[2.75rem]";

/** The heading of a part of a page. */
export const SECTION_TITLE = "text-sm font-semibold";

/** The heading of a part of the panel beside a document or the list. */
export const PANEL_HEADING = "text-xs font-medium text-muted";

/** The classes every card has: a rounded fill that rests on the ground, with only a faint shadow. */
export const CARD = "rounded-2xl border border-line bg-card p-4 shadow-card";

/** A text field or a drop-down. */
export const FIELD =
  "rounded-xl border border-line bg-surface px-3 py-2 text-base text-foreground sm:py-1.5 sm:text-sm";

/** A button that does the main thing on its page. */
export const BUTTON_PRIMARY =
  "rounded-full bg-foreground px-4 py-2 text-sm font-medium text-surface transition-opacity hover:opacity-90 sm:py-1.5";

/** A button that does something less important, or a link shaped like one. */
export const BUTTON =
  "rounded-full border border-line bg-surface px-4 py-2 text-sm transition-colors hover:bg-raised sm:py-1.5";
