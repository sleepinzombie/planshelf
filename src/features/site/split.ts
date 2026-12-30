/**
 * @file Where the line between the two sides of the opening window may be, as the raw side's share
 * of the width in percent.
 */

/** The least and most of the width the raw side takes, and where it starts. */
export const SPLIT = { min: 25, max: 75, start: 50 } as const;

/** How far one press of an arrow key moves the line, in percent. */
const STEP = 5;

/**
 * Keeps a position between the limits.
 * @param percent - The position asked for.
 * @returns A whole number of percent within {@link SPLIT}.
 * @example
 * limitSplit(90); // 75
 */
export const limitSplit = (percent: number): number =>
  Math.round(Math.min(Math.max(percent, SPLIT.min), SPLIT.max));

/**
 * Works out the position a key asks for.
 * @param key - The key that was pressed.
 * @param current - Where the line is.
 * @returns The new position, or null for a key that does nothing here.
 * @example
 * splitForKey("ArrowLeft", 50); // 45
 */
export const splitForKey = (key: string, current: number): number | null => {
  switch (key) {
    case "ArrowLeft":
      return limitSplit(current - STEP);
    case "ArrowRight":
      return limitSplit(current + STEP);
    case "Home":
      return SPLIT.min;
    case "End":
      return SPLIT.max;
    case "Enter":
      return SPLIT.start;
    default:
      return null;
  }
};
