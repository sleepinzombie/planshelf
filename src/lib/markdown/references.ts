/**
 * @file Finds the pull requests and issues a text refers to by number, such as `#12` or
 * `example-owner/example-repo#12`, and builds the address of each on GitHub. It works on plain
 * text and knows nothing about Markdown, so what counts as a reference is decided in one place.
 */

import { isRepoName } from "./context";

/** A pull request or an issue, which GitHub numbers together. */
export type Reference = {
  /** The repository it is in, as `owner/name`. */
  repo: string;
  /** Its number. */
  number: number;
};

/** A reference found in a text, with where it sits. */
export type ReferenceMatch = {
  /** The reference. */
  reference: Reference;
  /** Where the reference starts in the text. */
  start: number;
  /** Where the reference ends in the text, exclusive. */
  end: number;
};

// A number has one to seven digits and does not start with zero, so `#0`, `#007` and a long run
// of digits stay text. The lookbehind keeps `C#1`, `page#2`, `/#3`, `##4` and `1.#5` out, and the
// lookahead keeps `#12abc` out.
const REFERENCE = /(?<![\w#/.&-])(?:([A-Za-z0-9._-]+\/[A-Za-z0-9._-]+))?#([1-9]\d{0,6})(?![\w#])/g;

/**
 * Finds the references in a text. A number on its own means the document's repository, but only
 * when the document lists exactly one, because with several a guess could point at the wrong pull
 * request. The `owner/name#12` form always works.
 * @param text - The text to search.
 * @param repos - The repositories the document lists.
 * @returns The references, in the order they appear, without overlaps.
 * @example
 * findReferences("see #12", ["example-owner/example-repo"]);
 * // [{ reference: { repo: "example-owner/example-repo", number: 12 }, start: 4, end: 7 }]
 */
export const findReferences = (text: string, repos: readonly string[]): ReferenceMatch[] => {
  const only = repos.length === 1 ? repos[0] : undefined;
  const bareRepo = only !== undefined && isRepoName(only) ? only : null;
  return [...text.matchAll(REFERENCE)].flatMap((match) => {
    const [whole, explicit, digits] = match;
    const repo = explicit ?? bareRepo;
    if (
      repo === null ||
      digits === undefined ||
      (explicit !== undefined && !isRepoName(explicit))
    ) {
      return [];
    }
    return [
      {
        reference: { repo, number: Number(digits) },
        start: match.index,
        end: match.index + whole.length,
      },
    ];
  });
};

/**
 * The text that stands for a reference, which is also what marks a link made for it.
 * @param reference - The reference.
 * @returns The text, such as `example-owner/example-repo#12`.
 */
export const referenceKey = (reference: Reference): string =>
  `${reference.repo}#${reference.number}`;

/**
 * Builds the address of a pull request or an issue on GitHub. GitHub sends an address of the issue
 * form to the pull request page when the number is a pull request, so one form covers both.
 * @param reference - The reference. Its repository must have passed `isRepoName`.
 * @returns The address, with each part encoded.
 * @example
 * referenceUrl({ repo: "example-owner/example-repo", number: 12 });
 * // "https://github.com/example-owner/example-repo/issues/12"
 */
export const referenceUrl = (reference: Reference): string => {
  const [owner = "", name = ""] = reference.repo.split("/");
  return `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/issues/${reference.number}`;
};
