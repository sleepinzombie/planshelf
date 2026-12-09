"use client";

/**
 * @file What shows when a page fails in a way it did not expect. In production Next.js hides the
 * error's message from the browser, so this says only that something went wrong and offers to
 * try again. Failures of GitHub are handled by the pages themselves, with a message of their own.
 */

import { BUTTON } from "@/components/form-styles";

/**
 * Renders the fallback for an unexpected error.
 * @param props - Props from Next.js.
 * @param props.error - What was thrown. Not shown, because it may hold details that are not for the browser.
 * @param props.retry - Tries to render the page again.
 * @returns The fallback.
 */
const AppError = ({ retry }: { error: unknown; retry: () => void }) => (
  <section role="alert" className="rounded-2xl border border-bad/40 bg-bad/5 p-6">
    <h1 className="text-xl font-semibold tracking-tight">Something went wrong</h1>
    <p className="mt-2 text-muted">The page could not be shown. Trying again often helps.</p>
    <button type="button" onClick={() => retry()} className={`${BUTTON} mt-4`}>
      Try again
    </button>
  </section>
);

export default AppError;
