/**
 * @file The layout of every page that shows the repository: the sidebar and header around the page, and the command palette.
 * It checks the session itself, so the sidebar never shows for someone the gate would have refused.
 * A layout is not rendered again when someone moves between its pages, so each page also checks
 * for itself before it reads anything.
 */

import { cookies } from "next/headers";

import { AppFrame } from "@/components/app-frame";
import { CommandPalette } from "@/components/command-palette";
import { Sidebar } from "@/components/sidebar";
import { requireUser } from "@/lib/auth/viewer";
import { THEME_COOKIE, forcedTheme } from "@/lib/theme";

/**
 * Wraps a page in the sidebar and header, with the command palette beside it.
 * @param props - Layout props from Next.js.
 * @param props.children - The page.
 * @returns The frame with the page in it.
 */
const AppLayout = async ({ children }: LayoutProps<"/">) => {
  const user = await requireUser();
  const theme = forcedTheme((await cookies()).get(THEME_COOKIE)?.value);
  return (
    <>
      <AppFrame sidebar={<Sidebar login={user.login} theme={theme} />}>{children}</AppFrame>
      <CommandPalette />
    </>
  );
};

export default AppLayout;
