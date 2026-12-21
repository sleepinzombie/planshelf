/**
 * @file Prepares the save of an edited plan or doc: checks the changes, leaves every line of the
 * front matter that was not changed exactly as it was, sets `updated`, scans the text and works
 * out the index row, so that the commit holds the file and its row together.
 */

import { locateEntry } from "@/lib/catalog/entries";
import { parseFlowList, parseFrontMatter, type FrontMatter } from "@/lib/catalog/front-matter";
import { INDEX_PATH } from "@/lib/catalog/index-file";

import { joinDocument, normaliseNewlines, sameContent, splitDocument } from "./document";
import { EDITABLE_KEYS, STATUSES, editLines, validateFields, type Problem } from "./fields";
import { addIndexRow, indexRow, replaceIndexRow } from "./index-rows";
import { invalid, nothingToSave, secretFound, type Prepared } from "./result";
import { referenceWarnings, scanText } from "./scan";

/** What the editor hands over. */
export type EditInput = {
  /** The entry's path from the repository root. */
  path: string;
  /** The file as it was loaded. */
  original: string;
  /** The index file as it is now. */
  indexText: string;
  /** The front matter keys that were changed, with their new values. Unchanged ones may be left out. */
  changes: FrontMatter;
  /** Everything after the front matter, as edited. */
  body: string;
  /** Today's date in the owner's time zone, as `YYYY-MM-DD`. */
  today: string;
};

/**
 * Keeps only the values that differ from what the file has now, so a form that sends every field
 * does not rewrite a line that did not change.
 * @param current - The file's front matter.
 * @param changes - The values from the form.
 * @returns The values that differ, trimmed.
 */
const differing = (current: FrontMatter, changes: FrontMatter): FrontMatter =>
  Object.fromEntries(
    Object.entries(changes)
      .map(([key, value]) => [key, value.trim()] as const)
      .filter(([key, value]) => value !== (current[key] ?? "")),
  );

/**
 * Prepares an edit. The result holds the entry's new text and the index's, or says why the save
 * is refused.
 * @param input - The loaded file, the changes and today's date.
 * @returns The files to commit, or the reason for refusing.
 * @example
 * prepareEdit({ path, original, indexText, changes: { status: "active" }, body, today: "2026-01-02" });
 */
export const prepareEdit = (input: EditInput): Prepared => {
  const location = locateEntry(input.path);
  if (!location) {
    return invalid([{ field: "", message: "This is not a plan or a doc." }]);
  }
  const { type } = location;
  const original = normaliseNewlines(input.original);
  const parts = splitDocument(original);
  if (!parts) {
    return invalid([{ field: "", message: "The file has no front matter to edit." }]);
  }

  const current = parseFrontMatter(original);
  const changes = differing(current, input.changes);
  const problems: Problem[] = Object.keys(changes)
    .filter((key) => !EDITABLE_KEYS[type].includes(key))
    .map((key) => ({ field: key, message: `${key} cannot be changed` }));
  const merged = { ...current, ...changes };
  problems.push(...validateFields(type, changes));
  // The row needs a status its badge can show, even when only the body changed.
  if (changes.status === undefined && !STATUSES[type].includes(merged.status ?? "")) {
    problems.push({
      field: "status",
      message: `status must be one of ${STATUSES[type].join(", ")}`,
    });
  }
  if (problems.length > 0) {
    return invalid(problems);
  }

  const body = normaliseNewlines(input.body);
  const lines = editLines(type, parts.lines, changes);
  const finished = body === "" || body.endsWith("\n") ? body : `${body}\n`;
  if (sameContent(original, joinDocument({ lines, body: finished }))) {
    return nothingToSave();
  }

  const fields: FrontMatter = { ...merged, updated: input.today };
  const text = joinDocument({
    lines: editLines(type, lines, { updated: input.today }),
    body: finished,
  });
  const scan = scanText(text);
  if (scan.blocking.length > 0) {
    return secretFound(scan.blocking);
  }

  const row = indexRow(type, { ...fields, title: fields.title || location.stem }, input.path);
  const indexText =
    replaceIndexRow(input.indexText, input.path, row, type) ??
    addIndexRow(input.indexText, location.project, row, type);
  return {
    ok: true,
    path: input.path,
    files: [
      { path: input.path, text },
      { path: INDEX_PATH, text: indexText },
    ],
    warnings: [...scan.warnings, ...referenceWarnings(text, parseFlowList(fields.repos ?? ""))],
  };
};
