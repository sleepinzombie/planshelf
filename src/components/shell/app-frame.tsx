/**
 * @file The frame around every page of the app: the sidebar, and beside it a sticky header with the
 * breadcrumbs above the page. The page sits straight on the ground, which has a soft glow of colour
 * at its top. The sidebar and the header float over it as rounded cards. The window scrolls, so going
 * back, links to a heading and the button back to the top work as in any page. From the `lg` width up
 * the sidebar sits beside the page. Below it the sidebar is a drawer that a button in the header
 * opens. It closes on Escape, on a click outside it and when the page changes, it takes focus when it
 * opens and gives it back when it closes, and the page behind it is inert while it is open.
 */

"use client";

import { Menu } from "lucide-react";
import { usePathname } from "next/navigation";
import type { ReactElement, ReactNode } from "react";

import { Breadcrumbs } from "./breadcrumbs";
import { HistoryButtons } from "./history-buttons";
import { RefreshButton } from "./refresh-button";
import { Icon } from "@/components/ui/icon";
import { SidebarContext } from "@/components/shell/sidebar/sidebar-context";
import { useDrawer } from "./use-drawer";
import { useSidebarCollapse } from "./use-sidebar-collapse";

/**
 * Renders the frame.
 * @param props - The component's props.
 * @param props.collapsed - Whether the sidebar starts as a rail of icons, as the server read it from
 * the cookie, so the first response is already the right width.
 * @param props.sidebar - The sidebar, rendered on the server.
 * @param props.refresh - The refresh button at the right of the header.
 * @param props.children - The page.
 * @returns The sidebar, the header and the page.
 * @example
 * <AppFrame sidebar={<Sidebar login="example-user" />}>{page}</AppFrame>
 */
export const AppFrame = ({
  collapsed: startsCollapsed = false,
  sidebar,
  refresh = <RefreshButton />,
  children,
}: {
  collapsed?: boolean;
  sidebar: ReactNode;
  refresh?: ReactNode;
  children: ReactNode;
}): ReactElement => {
  const { open, show, hide, button, panel } = useDrawer(usePathname());
  const state = useSidebarCollapse(startsCollapsed);
  const { collapsed } = state;

  return (
    <SidebarContext value={state}>
      <div
        data-collapsed={collapsed ? "true" : "false"}
        className="group/side app-glow lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:transition-[grid-template-columns] lg:duration-200 lg:data-[collapsed=true]:grid-cols-[4rem_minmax(0,1fr)]"
      >
        {open && (
          <div
            aria-hidden="true"
            onClick={hide}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
          />
        )}
        <aside
          id="sidebar"
          ref={panel}
          tabIndex={-1}
          aria-label="Sidebar"
          className={`fixed inset-y-2 left-2 z-50 w-72 max-w-[85vw] overflow-y-auto rounded-3xl border border-line bg-surface p-3 shadow-float transition-[transform,visibility] duration-200 outline-none lg:sticky lg:top-2 lg:z-auto lg:my-2 lg:ml-2 lg:h-[calc(100vh-1rem)] lg:w-auto lg:max-w-none lg:translate-x-0 lg:bg-card lg:shadow-card lg:group-data-[collapsed=true]/side:p-2 ${
            open ? "translate-x-0" : "max-lg:invisible max-lg:-translate-x-[calc(100%+0.5rem)]"
          }`}
        >
          {sidebar}
        </aside>
        <div inert={open} className="flex min-h-screen min-w-0 flex-col lg:px-2">
          <header className="sticky top-0 z-30 px-2 pt-2 lg:px-0">
            <div className="flex h-12 items-center gap-2 rounded-full border border-line bg-surface/85 px-2 shadow-card backdrop-blur-lg">
              <button
                ref={button}
                type="button"
                aria-expanded={open}
                aria-controls="sidebar"
                onClick={show}
                className="flex size-9 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-foreground lg:hidden"
              >
                <span className="sr-only">Menu</span>
                <Icon icon={Menu} className="size-5" />
              </button>
              <HistoryButtons />
              <Breadcrumbs />
              {refresh}
            </div>
          </header>
          <main className="w-full flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">{children}</main>
        </div>
      </div>
    </SidebarContext>
  );
};
