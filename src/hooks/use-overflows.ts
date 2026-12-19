/**
 * @file A hook that tells whether an element's content is taller than the element is, which is how
 * a collapsed entry knows whether it has anything hidden.
 */

import { useEffect, useState, type RefObject } from "react";

/**
 * Says whether an element's content overflows it. It measures again whenever the element changes
 * size, such as when the window is resized, but only while `measuring` is true: an element that is
 * open to its full height cannot overflow, so the last answer is kept until it is closed again.
 * @param ref - The element.
 * @param measuring - Whether to measure now.
 * @returns Whether the content was taller than the element the last time it was measured.
 * @example
 * const overflows = useOverflows(body, !expanded);
 */
export const useOverflows = (ref: RefObject<HTMLElement | null>, measuring: boolean): boolean => {
  const [overflows, setOverflows] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || !measuring) {
      return undefined;
    }
    const observer = new ResizeObserver(() =>
      setOverflows(element.scrollHeight > element.clientHeight + 1),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, measuring]);
  return overflows;
};
