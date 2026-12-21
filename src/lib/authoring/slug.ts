/**
 * @file The names a new entry is given: its slug and its path in the repository.
 */

/** Kebab-case: lower-case letters and digits, joined by single hyphens. */
export const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// A long title makes an unwieldy path, so only its first words are kept.
const SLUG_WORDS = 6;

/**
 * Makes a slug from a title: lower case, anything else turned into hyphens, and only the first
 * few words kept.
 * @param title - The entry's title.
 * @returns The slug. Empty when the title has no letters or digits, such as one in another script.
 * @example
 * slugify("Planshelf: write plans and docs from the app"); // "planshelf-write-plans-and-docs-from"
 */
export const slugify = (title: string): string =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .split("-")
    .slice(0, SLUG_WORDS)
    .filter((word) => word !== "")
    .join("-");

/**
 * Gives a new entry's path. A plan carries the date it was created in its name and a doc does not,
 * because a doc is kept up to date rather than dated.
 * @param type - Whether it is a plan or a doc.
 * @param project - The project folder, in kebab-case.
 * @param slug - The slug, in kebab-case.
 * @param created - The date it is created, as `YYYY-MM-DD`. Only a plan uses it.
 * @returns The path from the repository root.
 * @example
 * entryPath("plan", "alpha", "first-idea", "2026-01-02"); // "plans/alpha/2026-01-02-first-idea.md"
 * entryPath("doc", "alpha", "notes", "2026-01-02"); // "docs/alpha/notes.md"
 */
export const entryPath = (
  type: "plan" | "doc",
  project: string,
  slug: string,
  created: string,
): string =>
  type === "plan" ? `plans/${project}/${created}-${slug}.md` : `docs/${project}/${slug}.md`;
