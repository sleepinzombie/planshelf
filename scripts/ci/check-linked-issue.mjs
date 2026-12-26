/**
 * @file Fails when a pull request's description does not say which issue it closes.
 *
 * GitHub closes an issue when a pull request that mentions it with a closing keyword is merged
 * into the default branch, and the project board then moves the issue to Done. This check makes
 * that link mandatory, so every pull request is tied to the work item it finishes.
 *
 * The description is read from `PR_BODY`. HTML comments are removed first, because the pull
 * request template's own hints contain example references that must not count. Accepted forms
 * are GitHub's closing keywords (`close`, `closes`, `closed`, `fix`, `fixes`, `fixed`,
 * `resolve`, `resolves`, `resolved`, in any letter case, optionally followed by a colon) and
 * then one of `#12`, `owner/repo#12` or a full issue URL.
 *
 * Run it from the repository root:
 *
 * ```sh
 * PR_BODY="Closes #12" node scripts/ci/check-linked-issue.mjs
 * ```
 */

import { fileURLToPath } from "node:url";

/** Exit code when the description closes an issue. */
export const EXIT_LINKED = 0;
/** Exit code when it does not. */
export const EXIT_UNLINKED = 1;

const closingReference =
  /\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?):?\s+(?:#\d+|[\w.-]+\/[\w.-]+#\d+|https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/issues\/\d+)\b/i;

/**
 * Removes every HTML comment, including ones that span several lines.
 * @param {string} text - Markdown that may contain `<!-- ... -->` comments.
 * @returns {string} The text with the comments taken out.
 * @example
 * stripHtmlComments("a <!-- Closes #1 --> b"); // "a  b"
 */
export const stripHtmlComments = (text) => text.replace(/<!--[\s\S]*?(?:-->|$)/g, "");

/**
 * Tells whether a pull request description closes at least one issue.
 * @param {string | undefined} body - The pull request description, which may be empty.
 * @returns {boolean} `true` when a closing keyword is followed by an issue reference outside
 * any HTML comment.
 * @example
 * hasClosingReference("Closes #12"); // true
 * hasClosingReference("Relates to #12"); // false
 * hasClosingReference("<!-- Closes #12 -->\nCloses #"); // false
 */
export const hasClosingReference = (body) => closingReference.test(stripHtmlComments(body ?? ""));

/**
 * Runs the check against `PR_BODY` and explains a failure.
 * @param {{ PR_BODY?: string }} [env] - Environment to read. Defaults to `process.env`.
 * @returns {number} {@link EXIT_LINKED} or {@link EXIT_UNLINKED}.
 * @example
 * process.exitCode = run({ PR_BODY: "Fixes #3" }); // 0
 */
export const run = (env = process.env) => {
  if (hasClosingReference(env.PR_BODY)) {
    console.log("check-linked-issue: the pull request closes an issue.");
    return EXIT_LINKED;
  }
  console.error(
    'check-linked-issue: add a line such as "Closes #12" to the pull request description, naming the issue this pull request finishes.',
  );
  return EXIT_UNLINKED;
};

// Run only when executed directly, not when imported by the tests.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = run();
}
