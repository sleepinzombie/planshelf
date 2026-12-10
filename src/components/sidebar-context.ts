/**
 * @file What the sidebar's parts share with the frame around it: whether the sidebar is collapsed,
 * and how to change that. The frame provides it, and the links and the toggle read it.
 */

"use client";

import { createContext, useContext } from "react";

/** The sidebar's state. */
export type SidebarState = {
  /** Whether the sidebar is a rail of icons on a wide screen. */
  collapsed: boolean;
  /** Collapses it, or opens it again, and remembers the choice. */
  toggle: () => void;
};

/**
 * Does nothing, for a sidebar that is shown without a frame.
 * @returns Nothing.
 */
const noop = (): void => undefined;

export const SidebarContext = createContext<SidebarState>({ collapsed: false, toggle: noop });

/**
 * Reads the sidebar's state.
 * @returns Whether it is collapsed and how to toggle it.
 * @example
 * const { collapsed } = useSidebar();
 */
export const useSidebar = (): SidebarState => useContext(SidebarContext);
