/**
 * @file The colour scheme in the browser. It holds the choice, and when it changes it sets `data-theme`
 * on the `html` element and writes the same cookie the server does, so the page changes at once with no
 * reload, and the next page the server renders has the same scheme. The server still sets
 * `data-theme` from the cookie for the first response, so nothing flashes.
 *
 * The form that posts to `/theme` stays as the way to choose without a script.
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

import { themeCookie, type ForcedTheme, type ThemeChoice } from "@/lib/preferences/theme";

/** What the provider shares. */
export type ThemeState = {
  /** The scheme in force, or undefined when following the system. */
  theme: ForcedTheme | undefined;
  /** Changes the scheme now, and remembers it. */
  setTheme: (choice: ThemeChoice) => void;
};

const ThemeContext = createContext<ThemeState | null>(null);

/**
 * Reads the colour scheme state.
 * @returns The state, or null outside a provider, such as when a component is rendered on its own.
 * @example
 * const state = useTheme();
 */
export const useTheme = (): ThemeState | null => useContext(ThemeContext);

/**
 * Provides the colour scheme to the page.
 * @param props - The component's props.
 * @param props.initial - The scheme the server read from the cookie.
 * @param props.children - The page.
 * @returns The page, with the state available to it.
 * @example
 * <ThemeProvider initial="dark">{page}</ThemeProvider>
 */
export const ThemeProvider = ({
  initial,
  children,
}: {
  initial: ForcedTheme | undefined;
  children: ReactNode;
}): ReactElement => {
  const [theme, setCurrent] = useState(initial);

  const setTheme = useCallback((choice: ThemeChoice): void => {
    const root = document.documentElement;
    if (choice === "system") {
      delete root.dataset.theme;
    } else {
      root.dataset.theme = choice;
    }
    document.cookie = themeCookie(choice, window.location.protocol === "https:");
    setCurrent(choice === "system" ? undefined : choice);
  }, []);

  const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme]);
  return <ThemeContext value={value}>{children}</ThemeContext>;
};
