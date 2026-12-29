/**
 * @file Where a tooltip goes: beside the thing it describes, a few pixels away, centred on it. The
 * tooltip is placed against the window, not against a parent, so no clipping or scrolling box
 * around the trigger can cut it off. Near an edge of the window it moves along far enough to stay
 * inside it.
 */

/** Which side of the trigger the tooltip appears on. */
export type Side = "top" | "right" | "bottom" | "left";

/** The part of a bounding box the placement needs. */
export type Box = { left: number; top: number; right: number; bottom: number };

/** How far the tooltip sits from its trigger, in pixels. */
export const GAP = 8;

/** The least room left between a tooltip and the edge of the window, in pixels. */
export const EDGE = 8;

/**
 * The classes that move the tooltip's own box so the point it is placed at is the middle of the
 * edge that faces the trigger. They are whole class names, so Tailwind finds them.
 */
export const ALIGN: Readonly<Record<Side, string>> = {
  top: "-translate-x-1/2 -translate-y-full",
  right: "-translate-y-1/2",
  bottom: "-translate-x-1/2",
  left: "-translate-x-full -translate-y-1/2",
};

/**
 * Works out the point a tooltip is placed at.
 * @param box - The trigger's bounding box, in window coordinates.
 * @param side - Which side of the trigger the tooltip is on.
 * @returns The left and top of the point, in window coordinates.
 * @example
 * tooltipPoint({ left: 10, top: 10, right: 50, bottom: 30 }, "right"); // { left: 58, top: 20 }
 */
export const tooltipPoint = (box: Box, side: Side): { left: number; top: number } => {
  const middleX = (box.left + box.right) / 2;
  const middleY = (box.top + box.bottom) / 2;
  switch (side) {
    case "top":
      return { left: middleX, top: box.top - GAP };
    case "bottom":
      return { left: middleX, top: box.bottom + GAP };
    case "left":
      return { left: box.left - GAP, top: middleY };
    case "right":
      return { left: box.right + GAP, top: middleY };
  }
};

/**
 * Works out how far to move along one axis to get inside the window. Something too long to fit
 * keeps its start in view, because that is where reading begins.
 * @param start - Where it starts.
 * @param end - Where it ends.
 * @param room - How long the window is.
 * @returns The distance to move, which is nothing when it already fits.
 */
const nudge = (start: number, end: number, room: number): number => {
  const past = end - (room - EDGE);
  return Math.max(EDGE - start, Math.min(0, -past));
};

/**
 * Works out how far a drawn tooltip has to move to be inside the window.
 * @param box - The tooltip's bounding box, in window coordinates.
 * @param view - The size of the window, without its scrollbars.
 * @param view.width - How wide it is.
 * @param view.height - How high it is.
 * @returns The distance to move right and down, negative for left and up.
 * @example
 * shiftInside({ left: 350, top: 40, right: 430, bottom: 70 }, { width: 400, height: 300 }); // { x: -38, y: 0 }
 */
export const shiftInside = (
  box: Box,
  view: { width: number; height: number },
): { x: number; y: number } => ({
  x: nudge(box.left, box.right, view.width),
  y: nudge(box.top, box.bottom, view.height),
});
