/**
 * @file What shows for an address the app does not have. It stands on its own, without the sidebar,
 * and says nothing about which addresses exist.
 */

import Link from "next/link";

import { Mark } from "@/components/ui/mark";
import { BUTTON, PAGE_TITLE } from "@/components/ui/styles";

/**
 * Renders the not-found message.
 * @returns The page's main content, with a way back.
 */
const NotFound = () => (
  <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
    <h1 className={`${PAGE_TITLE} flex items-center gap-2.5`}>
      <Mark />
      Not found
    </h1>
    <p className="text-muted">There is nothing at this address.</p>
    <Link prefetch={false} href="/" className={`${BUTTON} inline-block`}>
      Go to the start
    </Link>
  </main>
);

export default NotFound;
