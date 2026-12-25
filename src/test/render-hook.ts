/**
 * @file Runs a React hook in a test and lets the test read what it returns, change what it is given
 * and take it away. It needs a DOM, so a test file that uses it starts with the comment
 * `// @vitest-environment happy-dom`, which gives that file one and leaves every other test in Node.
 * It is small on purpose: what a hook returns is read through `result.current`, and every change goes
 * through React's `act`, so the effects and the updates they cause have run before the test looks.
 */

import { act, createElement, type ReactElement } from "react";
import { createRoot } from "react-dom/client";

// Tells React that a test is driving it, so it does not warn about updates made outside `act`.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** What {@link renderHook} gives back. */
export type RenderedHook<Result, Props> = {
  /** The latest value the hook returned. */
  result: { current: Result };
  /** Renders again with other arguments. */
  rerender: (props: Props) => Promise<void>;
  /** Takes the hook away, so its effects clean up. */
  unmount: () => Promise<void>;
};

/**
 * Renders a hook and runs its first effects.
 * @param hook - The hook, called with the props.
 * @param initialProps - What the hook is given the first time.
 * @returns The latest result and the ways to change or remove the hook.
 * @example
 * const { result, rerender } = await renderHook((text: string) => usePreview(text), "a");
 */
export const renderHook = async <Result, Props>(
  hook: (props: Props) => Result,
  initialProps: NoInfer<Props>,
): Promise<RenderedHook<Result, Props>> => {
  const result = { current: undefined as Result };
  /**
   * Calls the hook and keeps what it returned.
   * @param props - The component's props.
   * @param props.value - What the hook is given.
   * @returns Nothing is drawn.
   */
  const Probe = ({ value }: { value: Props }): null => {
    result.current = hook(value);
    return null;
  };
  /**
   * Makes the element that holds the hook.
   * @param value - What the hook is given.
   * @returns The element.
   */
  const element = (value: Props): ReactElement => createElement(Probe, { value });
  const root = createRoot(document.createElement("div"));
  await act(async () => root.render(element(initialProps)));
  return {
    result,
    /**
     * Renders again with other arguments.
     * @param props - What the hook is given now.
     * @returns Resolves once React has finished.
     */
    rerender: (props) => act(async () => root.render(element(props))),
    /**
     * Takes the hook away.
     * @returns Resolves once React has finished.
     */
    unmount: () => act(async () => root.unmount()),
  };
};
