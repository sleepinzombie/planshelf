/**
 * @file Works out where the account menu goes, as plain numbers, so the rule can be tested without a
 * browser: against the window, above the button, or beside the sidebar when it is a rail of icons.
 */

/** How far the menu sits from the button and from the edge of the window, in pixels. */
export const GAP = 8;

/** The menu's width, which is `w-64`, used to keep it inside the window. */
export const MENU_WIDTH = 256;

/** The parts of the page that decide the placement. */
export type PlacementInput = {
  /** The button's box. */
  box: { left: number; top: number; bottom: number; right: number };
  /** The sidebar's right edge, or the button's when there is no sidebar around it. */
  edge: number;
  /** Whether the sidebar is a rail of icons beside the page, so the menu goes beside it. */
  rail: boolean;
  /** The window's size. */
  window: { width: number; height: number };
};

/**
 * Says where the menu's left and bottom edges go, in pixels from the window's.
 * @param input - What decides the placement.
 * @param input.box - The button's box.
 * @param input.edge - The sidebar's right edge.
 * @param input.rail - Whether the sidebar is a rail of icons.
 * @param input.window - The window's size.
 * @returns The `left` and `bottom` to set on the menu.
 * @example
 * placeMenu({ box: { left: 12, top: 700, bottom: 740, right: 240 }, edge: 256, rail: false, window: { width: 1200, height: 800 } });
 * // { left: 12, bottom: 92 }
 */
export const placeMenu = ({
  box,
  edge,
  rail,
  window,
}: PlacementInput): { left: number; bottom: number } => {
  // Beside the rail, the menu starts at the sidebar's edge, not the button's, so it clears the border.
  const wanted = rail ? edge + GAP : box.left;
  return {
    left: Math.max(GAP, Math.min(wanted, window.width - MENU_WIDTH - GAP)),
    bottom: window.height - (rail ? box.bottom : box.top - GAP),
  };
};
