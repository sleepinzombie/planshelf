/**
 * @file The page content for a repository that could not be read. It says what went wrong in
 * words a person can act on, and shows nothing of what was read before the failure.
 */

import type { ReactElement } from "react";

import { SIGN_IN_PATH } from "@/lib/auth/return-to";
import type { GitHubErrorKind } from "@/lib/github/reader/errors";

import { BUTTON } from "./styles";

const MESSAGES: Record<GitHubErrorKind, { title: string; detail: string }> = {
  unauthorized: {
    title: "GitHub no longer accepts your sign-in",
    detail: "Your access was revoked or has expired. Signing in again fixes it.",
  },
  forbidden: {
    title: "GitHub does not allow this request",
    detail: "The app may not have been given access to the repository.",
  },
  "not-found": {
    title: "The repository could not be found",
    detail: "It does not exist, or your account cannot see it.",
  },
  "rate-limited": {
    title: "GitHub's rate limit is used up",
    detail: "Wait a few minutes and reload the page.",
  },
  unavailable: {
    title: "GitHub could not be reached",
    detail: "It may be having trouble. Reload the page in a moment.",
  },
  invalid: {
    title: "GitHub's answer could not be used",
    detail:
      "The repository may have more files than GitHub lists at once, or a file that is too large.",
  },
};

/**
 * Renders the explanation of a failure to read the repository.
 * @param props - The component's props.
 * @param props.kind - What went wrong.
 * @returns The explanation. It offers to sign in again only when that can help.
 * @example
 * <RepositoryError kind="not-found" />
 */
export const RepositoryError = ({ kind }: { kind: GitHubErrorKind }): ReactElement => {
  const message = MESSAGES[kind];
  return (
    <section role="alert" className="rounded-2xl border border-bad/40 bg-bad/5 p-6">
      <h1 className="text-xl font-semibold tracking-tight">{message.title}</h1>
      <p className="mt-2 text-muted">{message.detail}</p>
      {kind === "unauthorized" && (
        // A plain link rather than next/link, so nothing prefetches the sign-in route.
        <a href={SIGN_IN_PATH} className={`${BUTTON} mt-4 inline-block`}>
          Sign in again
        </a>
      )}
    </section>
  );
};
