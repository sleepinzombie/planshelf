// Fails when this public repository mentions the private repository that Planshelf reads.
//
// The private repository's owner and name are never written in this codebase. They reach the
// app only through the PLANS_REPO_OWNER and PLANS_REPO_NAME environment variables, and this
// check reads the same two variables (from GitHub Actions secrets in CI) so it can look for
// them without naming them. It scans:
//
//   - every file tracked by git;
//   - the messages of the commits in LEAK_CHECK_RANGE (a git revision range such as
//     "base..head"), or of HEAD alone when the variable is not set;
//   - any extra text in PR_TITLE and PR_BODY, so a pull request's own description is covered.
//
// It looks for the owner and name joined by "/", ":" or "%2F" (URL-encoded slash), in any
// letter case, which covers "owner/name", web and API URLs and SSH remotes. The name on its
// own is not checked, because a short common word would match ordinary prose.
//
// The check fails closed: when either variable is missing it exits with an error rather than
// passing, so a misconfigured workflow cannot silently skip it. Findings report only where the
// match is (file and line, commit, or PR field), never the matched text, so the values do not
// end up in CI logs.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Builds the matcher for one owner and name. The name must not be followed by a character that
// could continue a repository name, so "owner/name" does not match "owner/name-other". The owner
// must not be preceded by one either, so "other-owner/name" does not match. A trailing "." is
// allowed after the name so "owner/name.git" and a sentence ending in "owner/name." still match.
export function buildPattern(owner, name) {
  const separators = "(?:/|:|%2f)";
  return new RegExp(
    `(?<![A-Za-z0-9_.-])${escapeRegExp(owner)}${separators}${escapeRegExp(name)}(?![A-Za-z0-9_-])`,
    "i",
  );
}

// Returns the 1-based line numbers in `text` that mention the pair.
export function findLeakLines(text, pattern) {
  const lines = text.split(/\r?\n/);
  const hits = [];
  for (let index = 0; index < lines.length; index += 1) {
    if (pattern.test(lines[index])) {
      hits.push(index + 1);
    }
  }
  return hits;
}

function git(args) {
  return execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
}

function scanTrackedFiles(pattern) {
  const findings = [];
  const files = git(["ls-files", "-z"]).split("\0").filter(Boolean);
  for (const file of files) {
    let content;
    try {
      // Binary files are read as latin1 so any embedded ASCII text is still searched.
      content = readFileSync(file, "latin1");
    } catch {
      // A tracked file deleted in the working tree has nothing left to leak.
      continue;
    }
    for (const line of findLeakLines(content, pattern)) {
      findings.push(`${file}:${line}`);
    }
  }
  return findings;
}

function scanCommitMessages(pattern, range) {
  const findings = [];
  const format = "--format=%H%x00%B%x1e";
  const args = range ? ["log", format, range] : ["log", "-1", format];
  for (const record of git(args).split("\x1e")) {
    const [sha, message] = record.trim().split("\0");
    if (sha && message !== undefined && pattern.test(message)) {
      findings.push(`commit ${sha.slice(0, 12)} message`);
    }
  }
  return findings;
}

function scanPullRequestText(pattern, env) {
  const findings = [];
  for (const [field, label] of [
    ["PR_TITLE", "title"],
    ["PR_BODY", "body"],
  ]) {
    const value = env[field];
    if (value && pattern.test(value)) {
      findings.push(`pull request ${label}`);
    }
  }
  return findings;
}

export function run(env = process.env) {
  const owner = env.PLANS_REPO_OWNER?.trim();
  const name = env.PLANS_REPO_NAME?.trim();
  if (!owner || !name) {
    console.error(
      "check-leaks: PLANS_REPO_OWNER and PLANS_REPO_NAME must both be set. Refusing to pass without them.",
    );
    return 2;
  }

  const pattern = buildPattern(owner, name);
  const findings = [
    ...scanTrackedFiles(pattern),
    ...scanCommitMessages(pattern, env.LEAK_CHECK_RANGE?.trim()),
    ...scanPullRequestText(pattern, env),
  ];

  if (findings.length > 0) {
    console.error("check-leaks: the private repository is mentioned in:");
    for (const finding of findings) {
      console.error(`  ${finding}`);
    }
    return 1;
  }

  console.log("check-leaks: no mentions found.");
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = run();
}
