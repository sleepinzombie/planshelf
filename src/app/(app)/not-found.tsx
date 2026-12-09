/**
 * @file What shows when a page does not exist, or when the repository has no such plan or doc. It
 * keeps the sidebar, and says nothing about why, so it does not reveal which paths exist.
 */

import Link from "next/link";

import { BUTTON } from "@/components/form-styles";

/**
 * Renders the not-found message.
 * @returns The message, with a way back.
 */
const NotFound = () => (
  <section>
    <h1 className="text-3xl font-semibold tracking-tight">Not found</h1>
    <p className="mt-2 text-muted">There is nothing at this address.</p>
    <Link prefetch={false} href="/entries" className={`${BUTTON} mt-4 inline-block`}>
      Go to the list
    </Link>
  </section>
);

export default NotFound;
