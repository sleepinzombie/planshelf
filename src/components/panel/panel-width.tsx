/**
 * @file The width of the panel beside a document or the list, shared by everything that shows or changes it. The
 * app's layout holds it, because a layout stays while the reader moves between documents, so the
 * width stays too, also on a page the browser kept for Back.
 */

"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";

import { PANEL_WIDTH, panelCookie } from "@/lib/preferences/panel";

/** The width and the ways to change it. */
export type PanelWidth = {
  /** The width that was chosen, in pixels. A small window can show the panel narrower. */
  width: number;
  /** Shows another width, such as while the line is dragged. */
  resize: (width: number) => void;
  /** Shows a width and remembers it. */
  save: (width: number) => void;
};

/**
 * Does nothing, for a document that is shown without the app's layout.
 */
const noop = (): void => undefined;

const PanelWidthContext = createContext<PanelWidth>({
  width: PANEL_WIDTH,
  resize: noop,
  save: noop,
});

/**
 * Reads the panel's width.
 * @returns The width and the ways to change it.
 * @example
 * const { width } = usePanelWidth();
 */
export const usePanelWidth = (): PanelWidth => useContext(PanelWidthContext);

/**
 * Keeps the width for the pages inside it.
 * @param props - The component's props.
 * @param props.initial - The width the server read from the cookie.
 * @param props.children - The pages.
 * @returns The pages.
 * @example
 * <PanelWidthProvider initial={parsePanelWidth(cookie)}>{children}</PanelWidthProvider>
 */
export const PanelWidthProvider = ({
  initial,
  children,
}: {
  initial: number;
  children: ReactNode;
}): ReactElement => {
  const [width, resize] = useState(initial);
  const save = useCallback((next: number): void => {
    resize(next);
    // The server reads this on the next full load, so the panel starts at this width.
    document.cookie = panelCookie(next, window.location.protocol === "https:");
  }, []);
  const value = useMemo(() => ({ width, resize, save }), [width, save]);
  return <PanelWidthContext value={value}>{children}</PanelWidthContext>;
};

/**
 * Gives the column it is in the panel's width. It is an empty drawing with the width as an attribute,
 * because the Content Security Policy does not allow the inline style a width would otherwise need
 * in the markup the server sends. The limit in the stylesheet keeps the panel to its share of the
 * window when the window gets smaller, and the margin makes room for the line at the column's edge.
 * @returns The drawing, which takes no height.
 * @example
 * <aside><PanelSizer />{panel}</aside>
 */
export const PanelSizer = (): ReactElement => (
  <svg
    aria-hidden="true"
    width={usePanelWidth().width}
    height="0"
    className="-mr-px hidden max-w-[40vw] xl:block"
  />
);
