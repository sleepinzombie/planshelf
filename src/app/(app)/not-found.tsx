/**
 * @file What shows when a page does not exist, or when the repository has no such plan or doc. It
 * keeps the navigation bar, and says nothing about why, so it does not reveal which paths exist.
 */

import Link from "next/link";

/**
 * Renders the not-found message.
 * @returns The message, with a way back.
 */
const NotFound = () => (
  <section>
    <h1 className="text-2xl font-semibold tracking-tight">Not found</h1>
    <p className="mt-2 text-zinc-600 dark:text-zinc-400">There is nothing at this address.</p>
    <Link
      prefetch={false}
      href="/entries"
      className="mt-4 inline-block rounded-md border px-4 py-2 text-sm"
    >
      Go to the list
    </Link>
  </section>
);

export default NotFound;
