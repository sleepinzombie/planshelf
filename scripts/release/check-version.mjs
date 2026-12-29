/**
 * @file Fails when the version in `package.json` cannot be released: it is not a plain
 * `major.minor.patch` version, its tag already exists, or it is not higher than the latest
 * release, and when `CHANGELOG.md` does not say what is in it. It runs on pull requests into `release`, so a release that forgot its version bump is
 * stopped before it is merged, not after production has already moved.
 *
 * Run it from the repository root, with the tags fetched:
 *
 * ```sh
 * node scripts/release/check-version.mjs
 * ```
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { checkChangelog } from "./changelog.mjs";
import {
  compareVersions,
  latestVersion,
  parseVersion,
  readPackageVersion,
  releaseTags,
} from "./version.mjs";

/** Exit code when the version can be released. */
export const EXIT_OK = 0;
/** Exit code when it cannot. */
export const EXIT_FAILED = 1;

/**
 * Checks a version against the tags that already exist.
 * @param {string} version - The version in `package.json`.
 * @param {string[]} tags - The release tags of the repository.
 * @returns {string | null} What is wrong, or null when the version can be released.
 * @example
 * checkVersion("1.0.1", ["v1.0.0"]); // null
 * checkVersion("1.0.0", ["v1.0.0"]); // "v1.0.0 is already released. ..."
 */
export const checkVersion = (version, tags) => {
  if (!parseVersion(version)) {
    return `"${version}" is not a major.minor.patch version.`;
  }
  if (tags.includes(`v${version}`)) {
    return `v${version} is already released. Bump the version on main with bun run bump first.`;
  }
  const latest = latestVersion(tags);
  if (latest && compareVersions(version, latest) < 0) {
    return `${version} is lower than the latest release, ${latest}.`;
  }
  return null;
};

/**
 * Runs the check against this repository and explains a failure.
 * @returns {number} {@link EXIT_OK} or {@link EXIT_FAILED}.
 * @example
 * process.exitCode = run();
 */
export const run = () => {
  const version = readPackageVersion();
  const problem =
    checkVersion(version, releaseTags()) ??
    checkChangelog(readFileSync("CHANGELOG.md", "utf8"), version);
  if (problem) {
    console.error(problem);
    return EXIT_FAILED;
  }
  console.log(`Version ${version} can be released.`);
  return EXIT_OK;
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = run();
}
