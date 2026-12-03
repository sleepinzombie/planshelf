/**
 * @file Where sign-out lands. It sits under `/auth/`, outside the request gate, because sending
 * someone who has just signed out to the home page would bounce them through GitHub and sign
 * them straight back in. It shows nothing private, only a way to sign in again.
 */

import { SIGN_IN_PATH } from "@/lib/auth/return-to";

/**
 * Renders the signed-out page.
 * @returns The page's main content.
 */
const SignedOut = () => (
  <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 font-sans">
    <h1 className="text-3xl font-semibold tracking-tight">Planshelf</h1>
    <p className="text-zinc-600 dark:text-zinc-400">You have signed out.</p>
    {/* A plain link rather than next/link, so nothing prefetches the sign-in route. */}
    <a href={SIGN_IN_PATH} className="rounded-md border px-4 py-2 text-sm">
      Sign in with GitHub
    </a>
  </main>
);

export default SignedOut;
