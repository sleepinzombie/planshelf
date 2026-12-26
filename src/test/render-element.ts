/**
 * @file Puts a component into the page in a test, so the test can act on it as a person would. Like
 * `renderHook` it needs a DOM, so a test file that uses it starts with the comment
 * `// @vitest-environment happy-dom`.
 */

import { act, type ReactElement } from "react";
import { createRoot } from "react-dom/client";

// Tells React that a test is driving it, so it does not warn about updates made outside `act`.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** What {@link renderElement} gives back. */
export type RenderedElement = {
  /** The element the component was drawn into, which is part of the page. */
  container: HTMLElement;
  /** Takes the component away, so its effects clean up, and removes the container. */
  unmount: () => Promise<void>;
};

/**
 * Draws an element into the page and runs its first effects.
 * @param element - What to draw.
 * @returns The container and the way to take it away.
 * @example
 * const { container } = await renderElement(<CodeBlock>a = 1</CodeBlock>);
 */
export const renderElement = async (element: ReactElement): Promise<RenderedElement> => {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  await act(async () => root.render(element));
  return {
    container,
    /**
     * Takes the component away.
     * @returns Resolves once React has finished.
     */
    unmount: async () => {
      await act(async () => root.unmount());
      container.remove();
    },
  };
};
