/**
 * @file Maps between a position in the text and the same place in the preview. Both panes are
 * described by anchors, pairs of a source line and the scroll offset where that line starts, and a
 * place in one pane is found in the other by way of the source line it is at. Between two anchors the
 * line and the offset change together in a straight line, so a block that is taller than the view
 * still scrolls smoothly through the lines it holds.
 */

/** A source line, counted from 1, and the scroll offset in pixels where it starts. */
export type Anchor = { line: number; top: number };

/**
 * Puts anchors in order and makes them usable for both directions: lines strictly increase and
 * offsets never go back, because a block that is measured above an earlier one is a layout glitch
 * and would make the mapping jump.
 * @param anchors - The anchors in any order. A line may appear more than once.
 * @returns A new list with each line once, in order, and offsets that never decrease.
 * @example
 * normalize([{ line: 3, top: 10 }, { line: 1, top: 0 }]); // [{ line: 1, top: 0 }, { line: 3, top: 10 }]
 */
export const normalize = (anchors: readonly Anchor[]): Anchor[] => {
  const result: Anchor[] = [];
  for (const anchor of [...anchors].sort((a, b) => a.line - b.line)) {
    const last = result.at(-1);
    if (last === undefined || anchor.line > last.line) {
      result.push({ line: anchor.line, top: Math.max(anchor.top, last?.top ?? anchor.top) });
    }
  }
  return result;
};

/**
 * Finds the source line at a scroll offset.
 * @param anchors - Normalised anchors of the pane.
 * @param top - The scroll offset, in pixels.
 * @returns The line, with a fraction for how far into it the offset is. The first line when there
 * are no anchors, and the first or last anchor's line outside them.
 * @example
 * lineAt([{ line: 1, top: 0 }, { line: 11, top: 100 }], 50); // 6
 */
export const lineAt = (anchors: readonly Anchor[], top: number): number => {
  const first = anchors[0];
  const last = anchors.at(-1);
  if (first === undefined || last === undefined || top <= first.top) {
    return first?.line ?? 1;
  }
  if (top >= last.top) {
    return last.line;
  }
  const index = anchors.findIndex(
    (anchor, i) => anchor.top <= top && top < (anchors[i + 1]?.top ?? Infinity),
  );
  const before = anchors[index] as Anchor;
  const after = anchors[index + 1] as Anchor;
  return before.line + ((top - before.top) / (after.top - before.top)) * (after.line - before.line);
};

/**
 * Finds the scroll offset where a source line starts.
 * @param anchors - Normalised anchors of the pane.
 * @param line - The line, which may have a fraction.
 * @returns The offset, in pixels. Zero when there are no anchors, and the first or last anchor's
 * offset outside them.
 * @example
 * topFor([{ line: 1, top: 0 }, { line: 11, top: 100 }], 6); // 50
 */
export const topFor = (anchors: readonly Anchor[], line: number): number => {
  const first = anchors[0];
  const last = anchors.at(-1);
  if (first === undefined || last === undefined || line <= first.line) {
    return first?.top ?? 0;
  }
  if (line >= last.line) {
    return last.top;
  }
  const index = anchors.findIndex(
    (anchor, i) => anchor.line <= line && line < (anchors[i + 1]?.line ?? Infinity),
  );
  const before = anchors[index] as Anchor;
  const after = anchors[index + 1] as Anchor;
  return (
    before.top + ((line - before.line) / (after.line - before.line)) * (after.top - before.top)
  );
};

/**
 * Finds where the other pane should scroll to, given where this one is.
 * @param from - Normalised anchors of the pane that was scrolled.
 * @param to - Normalised anchors of the pane to move.
 * @param top - The scrolled pane's offset.
 * @param limits - The farthest each pane can scroll. When the scrolled pane is at its start or its
 * end, the other goes to its own, so the two meet at both ends however the blocks in between fall.
 * @param limits.from - The farthest the scrolled pane can scroll.
 * @param limits.to - The farthest the pane to move can scroll.
 * @returns The offset for the other pane.
 * @example
 * followOffset(textAnchors, previewAnchors, textarea.scrollTop, { from: 900, to: 1200 });
 */
export const followOffset = (
  from: readonly Anchor[],
  to: readonly Anchor[],
  top: number,
  limits: { from: number; to: number },
): number => {
  if (top <= 0) {
    return 0;
  }
  if (from.length < 2 || to.length < 2) {
    // With no blocks to go by, such as a preview that is still empty, the panes keep the same share.
    return limits.from > 0 ? Math.min((top / limits.from) * limits.to, limits.to) : 0;
  }
  if (limits.from > 0 && top >= limits.from - 1) {
    return limits.to;
  }
  return Math.min(Math.max(topFor(to, lineAt(from, top)), 0), limits.to);
};
