/**
 * @file The button that collapses the sidebar to a rail of icons and opens it again. It only shows on
 * a wide screen, where the sidebar can be a rail, and only once a script runs, because the choice is
 * made in the browser.
 */

"use client";

import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useSyncExternalStore, type ReactElement } from "react";

import { Icon } from "./icon";
import { useSidebar } from "./sidebar-context";
import { Tooltip } from "./tooltip";

/**
 * Subscribes to nothing. It only lets a value differ between the server and the browser.
 * @returns A function that unsubscribes, which does nothing.
 */
const subscribe = (): (() => void) => () => undefined;

/**
 * Renders the button.
 * @returns The button, or nothing before a script runs.
 * @example
 * <SidebarToggle />
 */
export const SidebarToggle = (): ReactElement | null => {
  const { collapsed, toggle } = useSidebar();
  const scripted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  if (!scripted) {
    return null;
  }
  const label = collapsed ? "Expand the sidebar" : "Collapse the sidebar";
  return (
    <Tooltip label={label}>
      <button
        type="button"
        aria-expanded={!collapsed}
        aria-controls="sidebar"
        aria-label={label}
        onClick={toggle}
        className="ml-auto hidden size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-raised hover:text-foreground lg:flex lg:group-data-[collapsed=true]/side:ml-0"
      >
        <Icon icon={collapsed ? PanelLeftOpen : PanelLeftClose} className="size-5" />
      </button>
    </Tooltip>
  );
};
