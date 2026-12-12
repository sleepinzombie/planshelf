/**
 * @file The frame around every page of the app: the sidebar, and beside it a sticky header with the
 * breadcrumbs above the page. From the `lg` width up the sidebar sits beside the page. Below it
 * the sidebar is a drawer that a button in the header opens. It closes on Escape, on a click
 * outside it and when the page changes, it takes focus when it opens and gives it back when it
 * closes, and the page behind it is inert while it is open.
 */

"use client";

import { Menu } from "lucide-react";
import { usePathname } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { HistoryButtons } from "@/components/history-buttons";
import { Icon } from "@/components/icon";
import { SidebarContext } from "@/components/sidebar-context";
import { sidebarCookie } from "@/lib/sidebar";

/** The width from which the sidebar is always shown, as the same media query Tailwind's `lg` uses. */
const WIDE = "(min-width: 64rem)";

/**
 * Renders the frame.
 * @param props - The component's props.
 * @param props.collapsed - Whether the sidebar starts as a rail of icons, as the server read it from
 * the cookie, so the first response is already the right width.
 * @param props.sidebar - The sidebar, rendered on the server.
 * @param props.children - The page.
 * @returns The sidebar, the header and the page.
 * @example
 * <AppFrame sidebar={<Sidebar login="example-user" />}>{page}</AppFrame>
 */
export const AppFrame = ({
  collapsed: startsCollapsed = false,
  sidebar,
  children,
}: {
  collapsed?: boolean;
  sidebar: ReactNode;
  children: ReactNode;
}): ReactElement => {
  const pathname = usePathname();
  // The drawer remembers the page it was opened on, so it is closed again as soon as the page
  // changes, without an effect that sets state.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn !== null && openOn === pathname;
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const wasOpen = useRef(false);
  const [collapsed, setCollapsed] = useState(startsCollapsed);

  const toggle = useCallback((): void => {
    const next = !collapsed;
    setCollapsed(next);
    // The server reads this on the next page, so the sidebar keeps its width without a flash.
    document.cookie = sidebarCookie(next, window.location.protocol === "https:");
  }, [collapsed]);
  const state = useMemo(() => ({ collapsed, toggle }), [collapsed, toggle]);

  useEffect(() => {
    if (open) {
      panel.current?.focus();
    } else if (wasOpen.current) {
      button.current?.focus();
    }
    wasOpen.current = open;
  }, [open]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    /**
     * Closes the drawer.
     * @returns Nothing.
     */
    const close = (): void => setOpenOn(null);
    /**
     * Closes the drawer on Escape.
     * @param event - The key press.
     */
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        close();
      }
    };
    const wide = window.matchMedia(WIDE);
    /**
     * Closes the drawer when the window becomes wide enough to show the sidebar for good, so the
     * page is not left inert.
     * @param event - The media query change.
     */
    const onResize = (event: MediaQueryListEvent): void => {
      if (event.matches) {
        close();
      }
    };
    document.addEventListener("keydown", onKey);
    wide.addEventListener("change", onResize);
    return () => {
      document.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onResize);
    };
  }, [open]);

  return (
    <SidebarContext value={state}>
      <div
        data-collapsed={collapsed ? "true" : "false"}
        className="group/side lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:transition-[grid-template-columns] lg:duration-200 lg:data-[collapsed=true]:grid-cols-[4rem_minmax(0,1fr)]"
      >
        {open && (
          <div
            aria-hidden="true"
            onClick={() => setOpenOn(null)}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
          />
        )}
        <aside
          id="sidebar"
          ref={panel}
          tabIndex={-1}
          aria-label="Sidebar"
          className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] overflow-y-auto border-r border-line bg-surface p-3 shadow-card transition-[transform,visibility] duration-200 outline-none lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:w-auto lg:max-w-none lg:translate-x-0 lg:bg-surface/70 lg:shadow-none lg:backdrop-blur ${
            open ? "translate-x-0" : "max-lg:invisible max-lg:-translate-x-full"
          }`}
        >
          {sidebar}
        </aside>
        <div inert={open} className="flex min-h-screen min-w-0 flex-col">
          <header className="sticky top-0 z-30 flex h-12 items-center gap-3 border-b border-line bg-background/75 px-4 backdrop-blur sm:px-6 lg:px-10">
            <button
              ref={button}
              type="button"
              aria-expanded={open}
              aria-controls="sidebar"
              onClick={() => setOpenOn(pathname)}
              className="-ml-2 flex size-10 items-center justify-center rounded-lg text-muted hover:bg-raised hover:text-foreground lg:hidden"
            >
              <span className="sr-only">Menu</span>
              <Icon icon={Menu} className="size-5" />
            </button>
            <HistoryButtons />
            <Breadcrumbs />
          </header>
          <main className="w-full flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-10">{children}</main>
        </div>
      </div>
    </SidebarContext>
  );
};
