/**
 * @file Whether the list shows a preview of a chosen row, and the button that changes it. The app's
 * layout holds the choice, because a layout stays while the reader moves between pages, so the choice
 * stays too, also on a list the browser kept for Back.
 */

"use client";

import { useHydrated } from "@altalyst/hookify";
import { PanelRight } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";

import { Icon } from "@/components/ui/icon";
import { previewCookie } from "@/lib/preferences/preview";

/** The choice and the way to change it. */
type PreviewChoice = { on: boolean; toggle: () => void };

const PreviewChoiceContext = createContext<PreviewChoice>({
  on: true,
  /**
   * Does nothing, for a list that is shown without the app's layout.
   * @returns Nothing.
   */
  toggle: () => undefined,
});

/**
 * Reads the choice.
 * @returns Whether the preview is on, and the way to change it.
 * @example
 * const { on } = usePreviewChoice();
 */
export const usePreviewChoice = (): PreviewChoice => useContext(PreviewChoiceContext);

/**
 * Keeps the choice for the pages inside it.
 * @param props - The component's props.
 * @param props.initial - The choice the server read from the cookie.
 * @param props.children - The pages.
 * @returns The pages.
 * @example
 * <PreviewChoiceProvider initial={isPreviewOn(cookie)}>{children}</PreviewChoiceProvider>
 */
export const PreviewChoiceProvider = ({
  initial,
  children,
}: {
  initial: boolean;
  children: ReactNode;
}): ReactElement => {
  const [on, setOn] = useState(initial);
  const toggle = useCallback((): void => {
    setOn(!on);
    // The server reads this on the next full load, so the list starts the way it was left.
    document.cookie = previewCookie(!on, window.location.protocol === "https:");
  }, [on]);
  const value = useMemo(() => ({ on, toggle }), [on, toggle]);
  return <PreviewChoiceContext value={value}>{children}</PreviewChoiceContext>;
};

/**
 * Renders the button that turns the preview on and off, on a screen wide enough to have one.
 * @returns The button, or nothing before a script runs.
 * @example
 * <PreviewSwitch />
 */
export const PreviewSwitch = (): ReactElement | null => {
  const { on, toggle } = usePreviewChoice();
  return useHydrated() ? (
    <button
      type="button"
      aria-pressed={on}
      title={on ? "Open a row's document straight away" : "Show a row beside the list first"}
      onClick={toggle}
      className="hidden shrink-0 items-center gap-1.5 rounded-full border border-line bg-card px-3.5 py-1.5 text-sm text-muted shadow-card transition-colors hover:text-foreground aria-pressed:bg-raised aria-pressed:text-foreground xl:flex"
    >
      <Icon icon={PanelRight} />
      Preview
    </button>
  ) : null;
};
