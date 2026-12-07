/**
 * @file The layout of every page that shows the repository: the navigation bar above the page.
 * It checks the session itself, so the bar never shows for someone the gate would have refused.
 * A layout is not rendered again when someone moves between its pages, so each page also checks
 * for itself before it reads anything.
 */

import { cookies } from "next/headers";

import { Nav } from "@/components/nav";
import { requireUser } from "@/lib/auth/viewer";
import { THEME_COOKIE, forcedTheme } from "@/lib/theme";

/**
 * Wraps a page in the navigation bar.
 * @param props - Layout props from Next.js.
 * @param props.children - The page.
 * @returns The bar and the page.
 */
const AppLayout = async ({ children }: LayoutProps<"/">) => {
  const user = await requireUser();
  const theme = forcedTheme((await cookies()).get(THEME_COOKIE)?.value);
  return (
    <>
      <Nav login={user.login} theme={theme} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </>
  );
};

export default AppLayout;
