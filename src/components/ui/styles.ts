/**
 * @file The classes that cards, headings, fields and buttons share across pages, so a form looks
 * the same wherever it is. Fields are 16px on a phone, so a browser does not zoom into them.
 */

/** The title of a page. */
export const PAGE_TITLE = "text-2xl font-semibold tracking-tight";

/** The heading of a part of a page. */
export const SECTION_TITLE = "text-sm font-semibold";

/** The classes every card has. A card is a thin outline with no shadow, which is kept for what floats. */
export const CARD = "rounded-xl border border-line bg-surface p-4";

/** The extra classes a card that is a link has. */
export const CARD_LINK =
  "transition-colors hover:border-accent/50 focus-visible:border-accent/50 block";

/** A text field or a drop-down. */
export const FIELD =
  "rounded-lg border border-line bg-surface px-3 py-2 text-base text-foreground sm:py-1.5 sm:text-sm";

/** A button that does the main thing on its page. */
export const BUTTON_PRIMARY =
  "rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-surface transition-opacity hover:opacity-90 sm:py-1.5";

/** A button that does something less important, or a link shaped like one. */
export const BUTTON =
  "rounded-lg border border-line bg-surface px-4 py-2 text-sm transition-colors hover:bg-raised sm:py-1.5";
