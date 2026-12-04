/**
 * @file Helpers for the project's semantic versions: reading and comparing them, and working out
 * from the Conventional Commits since the last release how big the next bump should be.
 *
 * A version is `major.minor.patch` with no pre-release part, and a release is the tag `v` plus
 * the version in `package.json`. The scripts that bump the version and check it before a release
 * are built on these helpers.
 */

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

/** The bump levels, from biggest to smallest. */
export const LEVELS = ["major", "minor", "patch"];

const VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const TAG = /^v(.+)$/;
// `feat!: ...` and `feat(scope)!: ...` mark a breaking change in the subject.
const BREAKING_SUBJECT = /^[a-z]+(?:\([^)]*\))?!:/;
const BREAKING_FOOTER = /^BREAKING[ -]CHANGE:/m;
const FEATURE_SUBJECT = /^feat(?:\([^)]*\))?:/;

/**
 * Reads a version.
 * @param {string} text - A version such as `1.2.3`.
 * @returns {[number, number, number] | null} Its major, minor and patch numbers, or null when
 * the text is not a plain `major.minor.patch` version.
 * @example
 * parseVersion("1.2.3"); // [1, 2, 3]
 * parseVersion("1.2"); // null
 */
export const parseVersion = (text) => {
  const match = VERSION.exec(text);
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null;
};

/**
 * Compares two versions.
 * @param {string} a - A valid version.
 * @param {string} b - A valid version.
 * @returns {number} Negative when `a` is older, positive when it is newer, 0 when they match.
 * @example
 * compareVersions("1.10.0", "1.9.0"); // 1
 */
export const compareVersions = (a, b) => {
  const left = parseVersion(a);
  const right = parseVersion(b);
  if (!left || !right) {
    throw new Error(`Cannot compare "${a}" and "${b}".`);
  }
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) {
      return left[index] - right[index];
    }
  }
  return 0;
};

/**
 * Picks the bump the commits since the last release call for: `major` for a breaking change,
 * `minor` for a new feature, and `patch` for anything else.
 * @param {string[]} messages - Full commit messages, subject first.
 * @returns {"major" | "minor" | "patch"} The suggested level.
 * @example
 * suggestLevel(["feat: add search (#9)", "fix: typo (#10)"]); // "minor"
 * suggestLevel(["feat!: drop the old sign-in"]); // "major"
 */
export const suggestLevel = (messages) => {
  if (messages.some((m) => BREAKING_SUBJECT.test(m) || BREAKING_FOOTER.test(m))) {
    return "major";
  }
  return messages.some((m) => FEATURE_SUBJECT.test(m)) ? "minor" : "patch";
};

/**
 * Applies a bump to a version.
 * @param {string} version - The current, valid version.
 * @param {"major" | "minor" | "patch"} level - How much to bump.
 * @returns {string} The next version.
 * @example
 * nextVersion("1.4.2", "minor"); // "1.5.0"
 */
export const nextVersion = (version, level) => {
  const parts = parseVersion(version);
  if (!parts) {
    throw new Error(`"${version}" is not a major.minor.patch version.`);
  }
  const [major, minor, patch] = parts;
  if (level === "major") {
    return `${major + 1}.0.0`;
  }
  return level === "minor" ? `${major}.${minor + 1}.0` : `${major}.${minor}.${patch + 1}`;
};

/**
 * Finds the highest release version among a list of tags.
 * @param {string[]} tags - Tag names. Anything that is not `v` plus a version is ignored.
 * @returns {string | null} The highest version, without the `v`, or null when there is none.
 * @example
 * latestVersion(["v1.2.0", "v1.10.0", "nightly"]); // "1.10.0"
 */
export const latestVersion = (tags) =>
  tags
    .map((tag) => TAG.exec(tag)?.[1] ?? "")
    .filter((version) => parseVersion(version))
    .reduce(
      (best, version) => (best === null || compareVersions(version, best) > 0 ? version : best),
      null,
    );

/**
 * Runs `git` in the current folder.
 * @param {string[]} args - The arguments.
 * @returns {string} Its output, without the trailing newline.
 */
export const git = (args) => execFileSync("git", args, { encoding: "utf8" }).trimEnd();

/**
 * Lists the release tags of the repository.
 * @returns {string[]} The names of the tags that start with `v` and a digit.
 */
export const releaseTags = () => git(["tag", "--list", "v[0-9]*"]).split("\n").filter(Boolean);

/**
 * Lists the commit messages since a tag, or in the whole history when there is none.
 * @param {string | null} tag - The tag to start after.
 * @returns {string[]} The full messages, newest first.
 */
export const messagesSince = (tag) =>
  git(["log", "--format=%B%x00", tag ? `${tag}..HEAD` : "HEAD"])
    .split("\0")
    .map((message) => message.trim())
    .filter(Boolean);

/**
 * Reads the version from `package.json`.
 * @param {string} [path] - The file to read.
 * @returns {string} The version it holds.
 */
export const readPackageVersion = (path = "package.json") =>
  JSON.parse(readFileSync(path, "utf8")).version;

/**
 * Writes a version into `package.json`, keeping the rest of the file as it is.
 * @param {string} version - The new, valid version.
 * @param {string} [path] - The file to change.
 */
export const writePackageVersion = (version, path = "package.json") => {
  const text = readFileSync(path, "utf8");
  const updated = text.replace(/("version":\s*")[^"]*(")/, `$1${version}$2`);
  if (updated === text && readPackageVersion(path) !== version) {
    throw new Error(`Could not set the version in ${path}.`);
  }
  writeFileSync(path, updated);
};
