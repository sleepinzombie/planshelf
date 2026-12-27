/**
 * @file Where sign-out lands. It sits under `/auth/`, outside the request gate, because sending
 * someone who has just signed out to the home page would bounce them through GitHub and sign
 * them straight back in. It shows nothing private, only a way to sign in again.
 */

import { Mark } from "@/components/ui/mark";
import { BUTTON_PRIMARY, PAGE_TITLE } from "@/components/ui/styles";
import { SIGN_IN_PATH } from "@/lib/auth/return-to";

/**
 * Renders the signed-out page.
 * @returns The page's main content.
 */
const SignedOut = () => (
  <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 font-sans">
    <h1 className={`${PAGE_TITLE} flex items-center gap-2.5`}>
      <Mark />
      Planshelf
    </h1>
    <p className="text-muted">You have signed out.</p>
    {/* A plain link rather than next/link, so nothing prefetches the sign-in route. */}
    <a href={SIGN_IN_PATH} className={`${BUTTON_PRIMARY} inline-block`}>
      Sign in with GitHub
    </a>
  </main>
);

export default SignedOut;
