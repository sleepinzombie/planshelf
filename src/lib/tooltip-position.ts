/**
 * @file Where a tooltip goes: beside the thing it describes, a few pixels away, centred on it. The
 * tooltip is placed against the window, not against a parent, so no clipping or scrolling box
 * around the trigger can cut it off.
 */

/** Which side of the trigger the tooltip appears on. */
export type Side = "top" | "right" | "bottom" | "left";

/** The part of a bounding box the placement needs. */
export type Box = { left: number; top: number; right: number; bottom: number };

/** How far the tooltip sits from its trigger, in pixels. */
export const GAP = 8;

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
