/**
 * @file Keeps `CHANGELOG.md` in step with releases: the bump gives the unreleased lines their
 * version and date, and the release check refuses a version that has no section of its own.
 *
 * A section starts at a `## ` heading, `## Unreleased` or `## 1.2.3 - 2026-01-31`, and its
 * entries are the lines that start with `- `.
 */

const UNRELEASED = "## Unreleased";

/**
 * Splits a changelog at its release headings.
 * @param {string} text - The whole file.
 * @returns {{ heading: string, entries: number }[]} Each section's heading line and how many
 * entries it has, in file order.
 */
const sectionsOf = (text) =>
  text
    .split(/^(?=## )/m)
    .filter((block) => block.startsWith("## "))
    .map((block) => ({
      heading: (block.split("\n", 1)[0] ?? "").trimEnd(),
      entries: block.match(/^- /gm)?.length ?? 0,
    }));

/**
 * Finds the section of a version.
 * @param {{ heading: string, entries: number }[]} sections - The changelog's sections.
 * @param {string} version - The version to find.
 * @returns {{ heading: string, entries: number } | undefined} The section, if there is one.
 */
const sectionOf = (sections, version) =>
  sections.find(({ heading }) => heading.startsWith(`## ${version} - `));

/**
 * Finds what stops a version from being released, as far as the changelog goes.
 * @param {string} text - The changelog.
 * @param {string} version - The version about to be released.
 * @returns {string | null} What is wrong, or null when nothing is.
 * @example
 * checkChangelog("## 1.1.0 - 2026-01-31\n\n- Search.\n", "1.1.0"); // null
 */
export const checkChangelog = (text, version) => {
  const sections = sectionsOf(text);
  if (!sectionOf(sections, version)?.entries) {
    return `CHANGELOG.md has no entries for ${version}. Run bun run bump on main first.`;
  }
  if (sections.some(({ heading, entries }) => heading === UNRELEASED && entries > 0)) {
    return `CHANGELOG.md still has entries under Unreleased. Move them into the ${version} section.`;
  }
  return null;
};

/**
 * Gives the unreleased entries a version and a date, leaving an empty "Unreleased" heading for the
 * next ones. A version that already has its entries is left as it is, so the bump can be run again.
 * @param {string} text - The changelog.
 * @param {string} version - The version being released.
 * @param {string} date - The day of the release, as `2026-01-31`.
 * @returns {string} The changed changelog.
 * @example
 * releaseChangelog("## Unreleased\n\n- Search.\n", "1.1.0", "2026-01-31");
 */
export const releaseChangelog = (text, version, date) => {
  if (checkChangelog(text, version) === null) {
    return text;
  }
  const sections = sectionsOf(text);
  if (sectionOf(sections, version)) {
    throw new Error(
      `CHANGELOG.md already has a ${version} section. Move what is under Unreleased into it.`,
    );
  }
  if (!sections.some(({ heading, entries }) => heading === UNRELEASED && entries > 0)) {
    throw new Error(
      `CHANGELOG.md has nothing under Unreleased. Say what ${version} changes there, then run the bump again.`,
    );
  }
  return text.replace(/^## Unreleased[^\S\n]*$/m, `${UNRELEASED}\n\n## ${version} - ${date}`);
};
