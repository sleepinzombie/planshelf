/**
 * @file Whether the sidebar is a rail of icons, and the way to change it. The choice is kept in a
 * cookie that the server reads on the next page, so the sidebar keeps its width without a flash.
 */

"use client";

import { useCallback, useMemo, useState } from "react";

import { sidebarCookie } from "@/lib/preferences/sidebar";

/** What the sidebar's children read through the context. */
export type SidebarCollapse = { collapsed: boolean; toggle: () => void };

/**
 * Keeps whether the sidebar is collapsed.
 * @param startsCollapsed - Whether it starts collapsed, as the server read it from the cookie.
 * @returns The state, the same object until the choice changes.
 * @example
 * const state = useSidebarCollapse(false);
 */
export const useSidebarCollapse = (startsCollapsed: boolean): SidebarCollapse => {
  const [collapsed, setCollapsed] = useState(startsCollapsed);
  const toggle = useCallback((): void => {
    const next = !collapsed;
    setCollapsed(next);
    // The server reads this on the next page, so the sidebar keeps its width without a flash.
    document.cookie = sidebarCookie(next, window.location.protocol === "https:");
  }, [collapsed]);
  return useMemo(() => ({ collapsed, toggle }), [collapsed, toggle]);
};
