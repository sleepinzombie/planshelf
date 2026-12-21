/**
 * @file The notice for a save or a review that did not go ahead: what happened, what to do, the
 * values that are not allowed, and where a scan found something. A conflict and a sign-in that has
 * run out also get a link that opens in a new tab, so the page the text is in is left alone.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import { CARD } from "@/components/ui/styles";
import { SIGN_IN_PATH } from "@/lib/auth/return-to";
import { editHref, historyHref } from "@/lib/navigation/hrefs";

import type { EditState } from "./edit-state";
import { FAILURE_MESSAGES } from "./failure-messages";

const LINK = "text-accent hover:underline";

/**
 * Renders the notice.
 * @param props - The component's props.
 * @param props.state - A failed state.
 * @param props.path - The entry's path.
 * @returns The notice.
 * @example
 * <FailureNotice state={{ status: "failed", reason: "conflict", problems: [], findings: [] }} path={path} />
 */
export const FailureNotice = ({
  state,
  path,
}: {
  state: Extract<EditState, { status: "failed" }>;
  path: string;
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
          <Link href={editHref(path)} target="_blank" rel="noopener" className={LINK}>
            Open the latest version
          </Link>
          <Link href={historyHref(path)} target="_blank" rel="noopener" className={LINK}>
            See the file&apos;s history
          </Link>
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
