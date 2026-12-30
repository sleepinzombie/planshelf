/**
 * @file The classes the public home page's parts share. They are its own, so that nothing about
 * the page has to change how the app's buttons look. The page is dark, apart from its panels.
 */

const PILL =
  "inline-flex items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap transition-opacity hover:opacity-85";

/** The main action. */
export const BUTTON_FILLED = `${PILL} bg-[#f4f5f8] text-[#090a0d]`;

/** A second action beside the main one. */
export const BUTTON_OUTLINE = `${PILL} border border-white/10 bg-white/5 text-white`;

/** A large heading. */
export const DISPLAY = "font-semibold tracking-[-0.045em] text-balance";

/** Quiet text on the dark ground. */
export const QUIET = "text-[#9298a8]";

/** A card on the dark ground. */
export const CARD_DARK = "rounded-3xl border border-white/8 bg-white/4";

/** A white card on a light panel. */
export const CARD_LIGHT = "rounded-2xl border border-white bg-surface/90 shadow-float";
