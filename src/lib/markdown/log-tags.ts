/**
 * @file Works out from the text of a log entry whether it records a decision, a release or a merged
 * pull request, for the tags on the log timeline.
 */

/** What a log entry records. */
export type LogTag = "decision" | "release" | "merged";

/** The tags of one log entry. */
export type LogEntryTags = {
  /** The tags that apply, in a fixed order: decision, release, merged. Empty when none is clear. */
  tags: LogTag[];
  /** The version a release names, such as `v1.2.0`. Set exactly when the tags include `release`. */
  version: string | null;
};

const DECISION = /\b(?:decided|decision|decisions)\b/i;
const MERGED = /(?<!\b(?:not|never|until|before)\s)(?<!\bun)\bmerged\b/i;
const RELEASE_VERB = /\b(?:released|published|tagged|shipped)\b/i;
const VERSION = /(?<![\w.])v?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)(?![\w.-]*\d)/;

/**
 * Tags a log entry. The rules are deliberately narrow, because the tags are only decoration and an
 * entry with no tag reads better than one with a wrong tag. A release needs both a release verb
 * and a version, so a version mentioned in passing is not one.
 * @param body - The entry's text, as Markdown.
 * @returns The entry's tags and, for a release, its version.
 * @example
 * tagsOf("v1.2.0 released and the pull request merged"); // { tags: ["release", "merged"], version: "v1.2.0" }
 */
export const tagsOf = (body: string): LogEntryTags => {
  const version = RELEASE_VERB.test(body) ? VERSION.exec(body)?.[1] : undefined;
  const tags: LogTag[] = [];
  if (DECISION.test(body)) {
    tags.push("decision");
  }
  if (version) {
    tags.push("release");
  }
  if (MERGED.test(body)) {
    tags.push("merged");
  }
  return { tags, version: version ? `v${version}` : null };
};
