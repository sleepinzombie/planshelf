/**
 * @file The layout of every page that shows the repository: the sidebar and header around the page, and the command palette.
 * It checks the session itself, so the sidebar never shows for someone the gate would have refused.
 * A layout is not rendered again when someone moves between its pages, so each page also checks
 * for itself before it reads anything. It is the root layout of these pages, so it holds the
 * document too.
 */

import { cookies } from "next/headers";
import { Suspense } from "react";

import { RootDocument } from "@/app/root-document";
import { AppFrame } from "@/components/shell/app-frame";
import { CommandPalette } from "@/components/shell/command-palette/command-palette";
import { RefreshButton } from "@/components/shell/refresh-button";
import { WatchedRefresh } from "@/components/shell/watched-refresh";
import { Sidebar } from "@/components/shell/sidebar/sidebar";
import { SidebarToggle } from "@/components/shell/sidebar/sidebar-toggle";
import { ThemeProvider } from "@/components/shell/theme-provider";
import { PanelWidthProvider } from "@/components/panel/panel-width";
import { requireUser } from "@/lib/auth/viewer";
import { PreviewChoiceProvider } from "@/features/entries/preview/preview-choice";
import { appVersion } from "@/lib/changelog/load";
import { PANEL_COOKIE, parsePanelWidth } from "@/lib/preferences/panel";
import { PREVIEW_COOKIE, isPreviewOn } from "@/lib/preferences/preview";
import { SIDEBAR_COOKIE, isCollapsed } from "@/lib/preferences/sidebar";
import { THEME_COOKIE, forcedTheme } from "@/lib/preferences/theme";
import {
  DEFAULT_WATCH_EVERY,
  WATCH_COOKIE,
  WATCH_EVERY_COOKIE,
  parseWatchEvery,
  parseWatchMode,
} from "@/lib/preferences/watch";

export { metadata } from "@/app/root-document";

// Every route renders on request. Nothing is generated at build time or cached by the CDN,
// because pages show private content and a nonce-based Content Security Policy needs a fresh
// nonce on every response. Child segments inherit this setting.
export const dynamic = "force-dynamic";

/**
 * Wraps a page in the sidebar and header, with the command palette beside it.
 * @param props - Layout props from Next.js.
 * @param props.children - The page.
 * @returns The frame with the page in it.
 */
const AppLayout = async ({ children }: LayoutProps<"/">) => {
  const user = await requireUser();
  const jar = await cookies();
  const theme = forcedTheme(jar.get(THEME_COOKIE)?.value);
  const collapsed = isCollapsed(jar.get(SIDEBAR_COOKIE)?.value);
  const watch = parseWatchMode(jar.get(WATCH_COOKIE)?.value) ?? "off";
  const every = parseWatchEvery(jar.get(WATCH_EVERY_COOKIE)?.value) ?? DEFAULT_WATCH_EVERY;
  return (
    <RootDocument theme={theme}>
      <ThemeProvider initial={theme}>
        <AppFrame
          collapsed={collapsed}
          refresh={
            watch === "off" ? (
              <RefreshButton />
            ) : (
              <Suspense fallback={<RefreshButton />}>
                <WatchedRefresh mode={watch} every={every} />
              </Suspense>
            )
          }
          sidebar={
            <Sidebar
              login={user.login}
              avatarUrl={user.avatarUrl}
              theme={theme}
              toggle={<SidebarToggle />}
              version={appVersion()}
            />
          }
        >
          <PanelWidthProvider initial={parsePanelWidth(jar.get(PANEL_COOKIE)?.value)}>
            <PreviewChoiceProvider initial={isPreviewOn(jar.get(PREVIEW_COOKIE)?.value)}>
              {children}
            </PreviewChoiceProvider>
          </PanelWidthProvider>
        </AppFrame>
        <CommandPalette />
      </ThemeProvider>
    </RootDocument>
  );
};

export default AppLayout;
