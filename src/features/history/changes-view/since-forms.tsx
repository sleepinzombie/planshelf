/**
 * @file The two ways to choose what the changes are counted from: a version of the file, or a
 * date. Both are ordinary GET forms, so they work without a script and every choice has an
 * address of its own that can be opened on another device.
 */

import type { ReactElement } from "react";

import type { HistoryCommit } from "@/lib/github/reader/types";
import { formatWhen } from "@/lib/format/date";
import { changesHref } from "@/lib/navigation/hrefs";

import { BUTTON, CARD, FIELD } from "@/components/ui/styles";
import { SelectField } from "@/components/ui/select-field";

/**
 * Renders the two forms.
 * @param props - The component's props.
 * @param props.path - The file's path from the repository root.
 * @param props.commits - The commits that changed the file, newest first.
 * @param props.since - The version the changes are counted from now, if there is one.
 * @param props.date - The date that was asked for, as typed, or null.
 * @returns The forms, or nothing when the file has no earlier version to choose.
 * @example
 * <SinceForms path={path} commits={commits} since={commits[1] ?? null} date={null} />
 */
export const SinceForms = ({
  path,
  commits,
  since,
  date,
}: {
  path: string;
  commits: readonly HistoryCommit[];
  since: HistoryCommit | null;
  date: string | null;
}): ReactElement | null => {
  const earlier = commits.slice(1);
  if (earlier.length === 0) {
    return null;
  }
  return (
    <div className={`${CARD} flex flex-wrap items-end gap-x-6 gap-y-4`}>
      <form method="get" action={changesHref(path)} className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-muted">Since this version</span>
          <SelectField name="since" defaultValue={since?.sha} className="max-w-md">
            {earlier.map((commit) => (
              <option key={commit.sha} value={commit.sha}>
                {[formatWhen(commit.date), commit.message || commit.sha.slice(0, 7)]
                  .filter(Boolean)
                  .join(" ")}
              </option>
            ))}
          </SelectField>
        </label>
        <button type="submit" className={BUTTON}>
          Show
        </button>
      </form>
      <form method="get" action={changesHref(path)} className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-muted">Or since this date</span>
          <input type="date" name="date" required defaultValue={date ?? ""} className={FIELD} />
        </label>
        <button type="submit" className={BUTTON}>
          Show
        </button>
      </form>
    </div>
  );
};
