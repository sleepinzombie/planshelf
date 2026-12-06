/**
 * @file The navigation bar shown above every page of the app: where to go, who is signed in, and
 * how to sign out.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import { CONVENTIONS_HREF } from "@/lib/plans/routes";
import { MAX_QUERY_LENGTH } from "@/lib/plans/search";

/**
 * Renders the navigation bar.
 * @param props - The component's props.
 * @param props.login - The signed-in user's GitHub login.
 * @returns The bar.
 * @example
 * <Nav login="example-user" />
 */
export const Nav = ({ login }: { login: string }): ReactElement => (
  <header className="border-b border-zinc-200 dark:border-zinc-800">
    <nav aria-label="Main" className="mx-auto flex max-w-6xl items-center gap-6 px-6 py-3 text-sm">
      {/* Prefetching is off, so nothing reads the repository until a page is actually opened. */}
      <Link prefetch={false} href="/" className="text-base font-semibold tracking-tight">
        Planshelf
      </Link>
      <Link prefetch={false} href="/" className="hover:underline">
        Dashboard
      </Link>
      <Link prefetch={false} href="/entries" className="hover:underline">
        List
      </Link>
      <Link prefetch={false} href={CONVENTIONS_HREF} className="hover:underline">
        Conventions
      </Link>
      <Link prefetch={false} href="/drift" className="hover:underline">
        Drift
      </Link>
      <form method="get" action="/search" role="search" className="ml-auto">
        <input
          type="search"
          name="q"
          maxLength={MAX_QUERY_LENGTH}
          aria-label="Search titles and content"
          placeholder="Search"
          className="w-40 rounded-md border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700"
        />
      </form>
      <span className="text-zinc-600 dark:text-zinc-400">{login}</span>
      <form method="post" action="/auth/logout">
        <button type="submit" className="rounded-md border px-3 py-1">
          Sign out
        </button>
      </form>
    </nav>
  </header>
);
