/**
 * @file Fails when this public repository mentions the private repository that Planshelf reads.
 *
 * The private repository's owner and name are never written in this codebase. They reach the
 * app only through the `PLANS_REPO_OWNER` and `PLANS_REPO_NAME` environment variables, and this
 * check reads the same two variables (from GitHub Actions secrets in CI) so it can look for
 * them without naming them. It scans:
 *
 * - every file tracked by git;
 * - the messages of the commits in `LEAK_CHECK_RANGE` (a git revision range such as
 *   `base..head`), or of `HEAD` alone when the variable is not set;
 * - the text in `PR_TITLE` and `PR_BODY`, so a pull request's own description is covered.
 *
 * It looks for the owner and name joined by `/`, `:` or `%2F` (a URL-encoded slash), in any
 * letter case, which covers `owner/name`, web and API URLs and SSH remotes. The name on its
 * own is not checked, because a short common word would match ordinary prose.
 *
 * The check fails closed: when either variable is missing it exits with an error rather than
 * passing, so a misconfigured workflow cannot silently skip it. Findings report only where the
 * match is (file and line, commit, or pull request field), never the matched text, so the
 * values do not end up in CI logs.
 *
 * Run it from the repository root:
 *
 * ```sh
 * PLANS_REPO_OWNER=… PLANS_REPO_NAME=… node scripts/check-leaks.mjs
 * ```
 */

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * Environment variables the check reads. Every field is optional because they come straight
 * from `process.env`; {@link run} decides what a missing value means.
 * @typedef {object} LeakCheckEnv
 * @property {string} [PLANS_REPO_OWNER] - Owner of the private repository.
 * @property {string} [PLANS_REPO_NAME] - Name of the private repository.
 * @property {string} [LEAK_CHECK_RANGE] - Git revision range whose commit messages are scanned.
 * @property {string} [PR_TITLE] - Pull request title to scan.
 * @property {string} [PR_BODY] - Pull request body to scan.
 */

/** Exit code when nothing mentions the private repository. */
export const EXIT_CLEAN = 0;
/** Exit code when at least one mention was found. */
export const EXIT_LEAK = 1;
/** Exit code when the owner or name is missing, so the check could not run. */
export const EXIT_MISCONFIGURED = 2;

/**
 * Escapes every character that has a meaning in a regular expression, so the value matches
 * only itself.
 * @param {string} value - Text to match literally.
 * @returns {string} The escaped text, safe to embed in a `RegExp` source.
 * @example
 * escapeRegExp("secret.notes"); // "secret\\.notes"
 */
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Builds the case-insensitive matcher for one owner and name.
 *
 * The owner must not be preceded by a character that could be part of a longer owner, so
 * `other-owner/name` does not match. The name must not be followed by one that could continue
 * a repository name, so `owner/name-archive` does not match. A trailing `.` is allowed after
 * the name, so `owner/name.git` and a sentence ending in `owner/name.` still match.
 * @param {string} owner - Owner of the private repository.
 * @param {string} name - Name of the private repository.
 * @returns {RegExp} A pattern that matches the pair joined by `/`, `:` or `%2F`.
 * @example
 * const pattern = buildPattern("example-owner", "secret.notes");
 * pattern.test("git@github.com:example-owner/secret.notes.git"); // true
 * pattern.test("example-owner/secret.notes-archive"); // false
 */
export const buildPattern = (owner, name) => {
  const separators = "(?:/|:|%2f)";
  return new RegExp(
    `(?<![A-Za-z0-9_.-])${escapeRegExp(owner)}${separators}${escapeRegExp(name)}(?![A-Za-z0-9_-])`,
    "i",
  );
};

/**
 * Finds the lines of a text that mention the pair.
 * @param {string} text - Text to scan. Both `\n` and `\r\n` line endings are understood.
 * @param {RegExp} pattern - Matcher from {@link buildPattern}.
 * @returns {number[]} The 1-based numbers of the matching lines, in order.
 * @example
 * findLeakLines("first\nexample-owner/secret.notes", pattern); // [2]
 */
export const findLeakLines = (text, pattern) =>
  text
    .split(/\r?\n/)
    .flatMap((line, index) => (pattern.test(line) ? [index + 1] : []));

/**
 * Runs git with the given arguments and returns its standard output.
 * @param {string[]} args - Arguments passed to git, without a shell.
 * @returns {string} The command's standard output.
 */
const git = (args) =>
  execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

/**
 * Scans every file tracked by git in the current working tree.
 * @param {RegExp} pattern - Matcher from {@link buildPattern}.
 * @returns {string[]} One `path:line` entry per matching line.
 */
const scanTrackedFiles = (pattern) =>
  git(["ls-files", "-z"])
    .split("\0")
    .filter(Boolean)
    .flatMap((file) => {
      let content;
      try {
        // Binary files are read as latin1 so any embedded ASCII text is still searched.
        content = readFileSync(file, "latin1");
      } catch {
        // A tracked file deleted in the working tree has nothing left to leak.
        return [];
      }
      return findLeakLines(content, pattern).map((line) => `${file}:${line}`);
    });

/**
 * Scans the full messages (subject and body) of a range of commits.
 * @param {RegExp} pattern - Matcher from {@link buildPattern}.
 * @param {string} [range] - Git revision range such as `base..head`. When missing, only
 * `HEAD` is scanned.
 * @returns {string[]} One entry per commit whose message matches.
 */
const scanCommitMessages = (pattern, range) => {
  const format = "--format=%H%x00%B%x1e";
  const args = range ? ["log", format, range] : ["log", "-1", format];
  return git(args)
    .split("\x1e")
    .flatMap((record) => {
      const [sha, message] = record.trim().split("\0");
      return sha && message !== undefined && pattern.test(message)
        ? [`commit ${sha.slice(0, 12)} message`]
        : [];
    });
};

/**
 * Scans the pull request title and body, when they are set.
 * @param {RegExp} pattern - Matcher from {@link buildPattern}.
 * @param {LeakCheckEnv} env - Environment holding `PR_TITLE` and `PR_BODY`.
 * @returns {string[]} One entry per pull request field that matches.
 */
const scanPullRequestText = (pattern, env) =>
  /** @type {const} */ ([
    ["PR_TITLE", "title"],
    ["PR_BODY", "body"],
  ]).flatMap(([field, label]) => {
    const value = env[field];
    return value && pattern.test(value) ? [`pull request ${label}`] : [];
  });

/**
 * Runs the whole check and prints where any mentions are, without printing them.
 * @param {LeakCheckEnv} [env] - Environment to read. Defaults to `process.env`.
 * @returns {number} {@link EXIT_CLEAN}, {@link EXIT_LEAK} or {@link EXIT_MISCONFIGURED}.
 * @example
 * const code = run({ PLANS_REPO_OWNER: "example-owner", PLANS_REPO_NAME: "secret.notes" });
 * process.exitCode = code;
 */
export const run = (env = process.env) => {
  const owner = env.PLANS_REPO_OWNER?.trim();
  const name = env.PLANS_REPO_NAME?.trim();
  if (!owner || !name) {
    console.error(
      "check-leaks: PLANS_REPO_OWNER and PLANS_REPO_NAME must both be set. Refusing to pass without them.",
    );
    return EXIT_MISCONFIGURED;
  }

  const pattern = buildPattern(owner, name);
  const findings = [
    ...scanTrackedFiles(pattern),
    ...scanCommitMessages(pattern, env.LEAK_CHECK_RANGE?.trim()),
    ...scanPullRequestText(pattern, env),
  ];

  if (findings.length > 0) {
    console.error("check-leaks: the private repository is mentioned in:");
    findings.forEach((finding) => console.error(`  ${finding}`));
    return EXIT_LEAK;
  }

  console.log("check-leaks: no mentions found.");
  return EXIT_CLEAN;
};

// Run only when executed directly, not when imported by the tests.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = run();
}
