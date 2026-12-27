/**
 * @file Sets the version in `package.json` for the next release, and gives the unreleased entries
 * of `CHANGELOG.md` that version and today's date. It is run on a branch of its own,
 * `chore/release-v<version>`, and the change goes to `main` before the release pull request is
 * opened, because nothing is pushed to `release` directly.
 *
 * With no argument it suggests the bump from the Conventional Commits since the last release tag:
 * a breaking change is a major bump, a `feat` a minor one and anything else a patch. An argument
 * overrides that: `major`, `minor` or `patch`, or an exact version such as `1.0.0`, which is how
 * the first release is set.
 *
 * Run it from the repository root:
 *
 * ```sh
 * bun run bump
 * bun run bump minor
 * bun run bump 1.0.0
 * ```
 */

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { releaseChangelog } from "./changelog.mjs";
import {
  LEVELS,
  compareVersions,
  latestVersion,
  messagesSince,
  nextVersion,
  parseVersion,
  readPackageVersion,
  releaseTags,
  suggestLevel,
  writePackageVersion,
} from "./version.mjs";

/** Exit code when the version was set. */
export const EXIT_OK = 0;
/** Exit code when it could not be. */
export const EXIT_FAILED = 1;

const USAGE = "Usage: bun run bump [major|minor|patch|<major.minor.patch>]";

/**
 * Works out the version to release.
 * @param {string | undefined} argument - What was given on the command line, if anything.
 * @param {{ current: string, latest: string | null, messages: string[] }} state - The version in
 * `package.json`, the latest released version and the commit messages since it.
 * @returns {{ version: string, reason: string }} The new version and why it was chosen.
 * @example
 * chooseVersion("minor", { current: "1.0.0", latest: "1.0.0", messages: [] }); // 1.1.0
 */
export const chooseVersion = (argument, state) => {
  const base = state.latest ?? state.current;
  let version;
  let reason;
  if (argument && parseVersion(argument)) {
    version = argument;
    reason = "given on the command line";
  } else if (argument && !LEVELS.includes(argument)) {
    throw new Error(USAGE);
  } else {
    const level = argument ?? suggestLevel(state.messages);
    version = nextVersion(base, level);
    reason = `${argument ? "chosen" : "suggested by the commits since the last release"}: ${level}`;
  }
  if (state.latest && compareVersions(version, state.latest) <= 0) {
    throw new Error(`${version} is not higher than the latest release, ${state.latest}.`);
  }
  return { version, reason };
};

/**
 * Sets the version in `package.json` and says what it did.
 * @param {string[]} [args] - The arguments after the script name. Defaults to the process's.
 * @returns {number} {@link EXIT_OK} or {@link EXIT_FAILED}.
 * @example
 * process.exitCode = run(["minor"]);
 */
export const run = (args = process.argv.slice(2)) => {
  try {
    if (args.length > 1) {
      throw new Error(USAGE);
    }
    const latest = latestVersion(releaseTags());
    const messages = messagesSince(latest ? `v${latest}` : null);
    const { version, reason } = chooseVersion(args[0], {
      current: readPackageVersion(),
      latest,
      messages,
    });
    // Worked out before anything is written, so a changelog that is not ready changes nothing.
    const changelog = releaseChangelog(
      readFileSync("CHANGELOG.md", "utf8"),
      version,
      new Date().toISOString().slice(0, 10),
    );
    writePackageVersion(version);
    writeFileSync("CHANGELOG.md", changelog);
    console.log(`package.json is now ${version} (${reason}).`);
    console.log(
      `Branch: chore/release-v${version}. Pull request title: chore: release v${version}`,
    );
    return EXIT_OK;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return EXIT_FAILED;
  }
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = run();
}
