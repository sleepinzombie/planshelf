"use client";

/**
 * @file What shows when a page fails in a way it did not expect. In production Next.js hides the
 * error's message from the browser, so this says only that something went wrong and offers to
 * try again. Failures of GitHub are handled by the pages themselves, with a message of their own.
 */

/**
 * Renders the fallback for an unexpected error.
 * @param props - Props from Next.js.
 * @param props.error - What was thrown. Not shown, because it may hold details that are not for the browser.
 * @param props.retry - Tries to render the page again.
 * @returns The fallback.
 */
const AppError = ({ retry }: { error: unknown; retry: () => void }) => (
  <section role="alert" className="rounded-md border border-red-300 p-6 dark:border-red-900">
    <h1 className="text-xl font-semibold">Something went wrong</h1>
    <p className="mt-2 text-zinc-600 dark:text-zinc-400">
      The page could not be shown. Trying again often helps.
    </p>
    <button
      type="button"
      onClick={() => retry()}
      className="mt-4 rounded-md border px-4 py-2 text-sm"
    >
      Try again
    </button>
  </section>
);

export default AppError;
