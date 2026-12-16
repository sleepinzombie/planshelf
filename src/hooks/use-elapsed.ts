/**
 * @file A hook that says when something has been going on for a while, such as a wait with no sign
 * of progress, so the page can say that it is taking longer than it should.
 */

"use client";

import { useEffect, useState } from "react";

/**
 * Says whether something has been going on for a given time.
 * @param active - Whether it is going on now. The count starts again each time it becomes true.
 * @param after - How long it has to go on, in milliseconds.
 * @returns True once it has gone on that long, and false again as soon as it stops.
 * @example
 * const slow = useElapsed(waiting, 45_000);
 */
export const useElapsed = (active: boolean, after: number): boolean => {
  const [elapsed, setElapsed] = useState(false);

  useEffect(() => {
    if (!active) {
      return undefined;
    }
    const timer = setTimeout(() => setElapsed(true), after);
    return () => {
      clearTimeout(timer);
      setElapsed(false);
    };
  }, [active, after]);

  return active && elapsed;
};
