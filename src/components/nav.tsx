/**
 * @file The navigation bar shown above every page of the app: where to go, who is signed in, and
 * how to sign out.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import { ThemeToggle } from "@/components/theme-toggle";
import { CONVENTIONS_HREF } from "@/lib/plans/routes";
import type { ForcedTheme } from "@/lib/theme";
import { MAX_QUERY_LENGTH } from "@/lib/plans/search";

/**
 * Renders the navigation bar.
 * @param props - The component's props.
 * @param props.login - The signed-in user's GitHub login.
 * @param props.theme - The colour scheme in force, or undefined when following the system.
 * @returns The bar.
 * @example
 * <Nav login="example-user" theme="dark" />
 */
export const Nav = ({ login, theme }: { login: string; theme?: ForcedTheme }): ReactElement => (
  <header className="border-b border-zinc-200 dark:border-zinc-800">
    {/* On a phone the bar has three rows: the name with the account, the links, and the search. From
        the `sm` width up it is one row. The order classes do this without any script. */}
    <nav
      aria-label="Main"
      className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 text-sm sm:gap-x-6 sm:px-6 sm:py-3"
    >
      {/* Prefetching is off, so nothing reads the repository until a page is actually opened. */}
      <Link
        prefetch={false}
        href="/"
        className="order-1 py-2 text-base font-semibold tracking-tight sm:py-0"
      >
        Planshelf
      </Link>
      <div className="order-3 flex w-full flex-wrap gap-x-5 sm:order-2 sm:w-auto sm:gap-x-6">
        <Link prefetch={false} href="/" className="py-2 hover:underline sm:py-0">
          Dashboard
        </Link>
        <Link prefetch={false} href="/entries" className="py-2 hover:underline sm:py-0">
          List
        </Link>
        <Link prefetch={false} href={CONVENTIONS_HREF} className="py-2 hover:underline sm:py-0">
          Conventions
        </Link>
        <Link prefetch={false} href="/drift" className="py-2 hover:underline sm:py-0">
          Drift
        </Link>
      </div>
      <form
        method="get"
        action="/search"
        role="search"
        className="order-4 w-full pb-1 sm:order-3 sm:ml-auto sm:w-auto sm:pb-0"
      >
        <input
          type="search"
          name="q"
          maxLength={MAX_QUERY_LENGTH}
          aria-label="Search titles and content"
          placeholder="Search"
          className="w-full rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-base sm:w-40 sm:px-2 sm:py-1 sm:text-sm dark:border-zinc-700"
        />
      </form>
      <span className="order-2 ml-auto min-w-0 truncate text-zinc-600 sm:order-4 sm:ml-0 dark:text-zinc-400">
        {login}
      </span>
      <div className="order-2 sm:order-5">
        <ThemeToggle current={theme} />
      </div>
      <form method="post" action="/auth/logout" className="order-2 sm:order-6">
        <button type="submit" className="rounded-md border px-3 py-2 sm:py-1">
          Sign out
        </button>
      </form>
    </nav>
  </header>
);
