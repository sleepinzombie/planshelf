/**
 * @file The notice for a save or a review that did not go ahead: what happened, what to do, the
 * values that are not allowed, and where a scan found something. A conflict and a sign-in that has
 * run out also get a link that opens in a new tab, so the page the text is in is left alone.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import { CARD } from "@/components/ui/styles";
import { SIGN_IN_PATH } from "@/lib/auth/return-to";

import type { EditState } from "./edit-state";
import { FAILURE_MESSAGES } from "./failure-messages";

const LINK = "text-accent hover:underline";

/**
 * Renders the notice.
 * @param props - The component's props.
 * @param props.state - A failed state.
 * @param props.reopen - Where to open the latest state of the repository after a conflict, in a new
 * tab, and what to call it.
 * @param props.reopen.href - The address.
 * @param props.reopen.label - What the link says.
 * @param props.history - Where the file's history is, if there is a file. A new entry has none yet.
 * @returns The notice.
 * @example
 * <FailureNotice state={failed} reopen={{ href: "/edit/plans/p/a.md", label: "Open the latest version" }} />
 */
export const FailureNotice = ({
  state,
  reopen,
  history,
}: {
  state: Extract<EditState, { status: "failed" }>;
  reopen: { href: string; label: string };
  history?: string;
}): ReactElement => {
  const message = FAILURE_MESSAGES[state.reason];
  return (
    <section role="alert" className={`${CARD} flex flex-col gap-2 border-bad/50`}>
      <h2 className="text-base font-semibold">{message.title}</h2>
      <p className="text-sm text-muted">{message.detail}</p>
      {(state.problems.length > 0 || state.findings.length > 0) && (
        <ul className="list-disc pl-5 text-sm">
          {[...state.problems, ...state.findings].map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
      {state.reason === "conflict" && (
        <p className="flex flex-wrap gap-4 text-sm">
          <Link href={reopen.href} target="_blank" rel="noopener" className={LINK}>
            {reopen.label}
          </Link>
          {history && (
            <Link href={history} target="_blank" rel="noopener" className={LINK}>
              See the file&apos;s history
            </Link>
          )}
        </p>
      )}
      {state.reason === "unauthorized" && (
        <p className="text-sm">
          <a href={SIGN_IN_PATH} target="_blank" rel="noopener" className={LINK}>
            Sign in again
          </a>
        </p>
      )}
    </section>
  );
};
