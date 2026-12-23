/**
 * @file A short guide at the top of the editor that says what each field does and, as important,
 * what it does not do. It is open by default because the fields look like they do more than they
 * do, and it folds away for someone who knows them.
 */

import type { ReactElement } from "react";

import { CARD } from "@/components/ui/styles";
import type { EntryType } from "@/lib/catalog/entries";

/** One field and what it means. */
type Guide = {
  /** The front matter key. */
  key: string;
  /** What the field is called on the form. */
  label: string;
  /** What it does, and what it does not do. */
  text: string;
  /** The types it applies to. */
  types: readonly EntryType[];
};

/** The fields, in the order the form shows them. */
const GUIDE: readonly Guide[] = [
  {
    key: "title",
    label: "Title",
    text: "The name shown in lists, search and the index. Changing it also updates the entry's row in the index. The file name does not change.",
    types: ["plan", "doc"],
  },
  {
    key: "status",
    label: "Status",
    text: "Where the entry stands. Any status of its type can be chosen. It changes the badge everywhere, including the index row.",
    types: ["plan", "doc"],
  },
  {
    key: "kind",
    label: "Kind",
    text: "What sort of doc it is: write-up, reference or decision. Shown in the index row and in lists.",
    types: ["doc"],
  },
  {
    key: "repos",
    label: "Repositories",
    text: "The repositories the entry is about, as [owner/name, ...]. A bare #123 in the text links to a repository only when exactly one is listed. With none or several, write owner/name#123. The names are not checked against GitHub.",
    types: ["plan", "doc"],
  },
  {
    key: "supersedes",
    label: "Replaces (a note only)",
    text: "The path of an older entry this one replaces. It is only recorded here and shown as a link. It does not mark the older entry abandoned or archived, and it does not change the older entry's row. Creating a new entry will do that.",
    types: ["plan", "doc"],
  },
  {
    key: "related",
    label: "Related",
    text: "Paths of other plans or docs that go with this one, as [path, ...]. Shown as links. Nothing else uses it.",
    types: ["doc"],
  },
  {
    key: "source",
    label: "Source",
    text: "Where another copy lives, such as a Confluence page. Free text, shown in the details of the entry and used for nothing else.",
    types: ["plan", "doc"],
  },
];

/**
 * Renders the guide.
 * @param props - The component's props.
 * @param props.type - Whether the entry is a plan or a doc, which decides which fields are listed.
 * @returns The guide.
 * @example
 * <FieldGuide type="plan" />
 */
export const FieldGuide = ({ type }: { type: EntryType }): ReactElement => (
  <details open className={`${CARD} text-sm`}>
    <summary className="cursor-pointer font-medium">What each field does</summary>
    <dl className="mt-3 grid gap-x-4 gap-y-2 sm:grid-cols-[11rem_1fr]">
      {GUIDE.filter((field) => field.types.includes(type)).map((field) => (
        <div key={field.key} className="contents">
          <dt className="font-medium">{field.label}</dt>
          <dd className="text-muted">{field.text}</dd>
        </div>
      ))}
      <div className="contents">
        <dt className="font-medium">Fixed</dt>
        <dd className="text-muted">
          The path, the project and the created date never change here. The updated date is set when
          you save, and only if something changed. Any line you do not touch stays exactly as it
          was.
        </dd>
      </div>
      <div className="contents">
        <dt className="font-medium">Scrolling</dt>
        <dd className="text-muted">
          When the text and the preview sit side by side, scrolling one scrolls the other to the
          same place. Untick the box above the text to scroll them separately.
        </dd>
      </div>
    </dl>
  </details>
);
