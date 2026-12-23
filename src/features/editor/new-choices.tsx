/**
 * @file The choices on the New page that come from a short list: the status, a doc's kind, and the
 * older entry this one replaces. They are drop-downs, so a value that its type does not have cannot
 * be picked, and the server checks them again whatever the form sent.
 */

"use client";

import type { ReactElement } from "react";

import { SelectField } from "@/components/ui/select-field";
import { DOC_KINDS } from "@/lib/catalog/entries";
import { STATUSES } from "@/lib/authoring/fields";

import type { ReplaceChoice } from "./load-new";
import { Labelled } from "./labelled";
import { withKind, type NewDraft } from "./new-draft";

/**
 * Renders the status, the kind of a doc, and what the entry replaces.
 * @param props - The component's props.
 * @param props.draft - The draft.
 * @param props.choices - Every plan and doc, for the choice of what this one replaces.
 * @param props.onChange - Called with the changes to make.
 * @returns The three choices.
 * @example
 * <NewChoices draft={draft} choices={choices} onChange={update} />
 */
export const NewChoices = ({
  draft,
  choices,
  onChange,
}: {
  draft: NewDraft;
  choices: readonly ReplaceChoice[];
  onChange: (change: Partial<NewDraft>) => void;
}): ReactElement => (
  <>
    <Labelled
      id="status"
      label="Status"
      hint="Where it stands. Any status of its type can be chosen."
    >
      <SelectField
        id="status"
        name="status"
        value={draft.status}
        onChange={(event) => onChange({ status: event.target.value })}
      >
        {STATUSES[draft.type].map((status) => (
          <option key={status} value={status}>
            {status}
          </option>
        ))}
      </SelectField>
    </Labelled>
    {draft.type === "doc" && (
      <Labelled
        id="kind"
        label="Kind"
        hint="Write-up, reference or decision. A decision starts from its own sections."
      >
        <SelectField
          id="kind"
          name="kind"
          value={draft.kind}
          onChange={(event) => onChange(withKind(draft, { kind: event.target.value }))}
        >
          {DOC_KINDS.map((kind) => (
            <option key={kind} value={kind}>
              {kind}
            </option>
          ))}
        </SelectField>
      </Labelled>
    )}
    <Labelled
      id="supersedes"
      label="Replaces (optional)"
      hint={`An older ${draft.type} that this one replaces. It is marked ${draft.type === "plan" ? "abandoned" : "archived"} in the same commit, in its file and in the index.`}
    >
      <SelectField
        id="supersedes"
        name="supersedes"
        value={draft.supersedes}
        onChange={(event) => onChange({ supersedes: event.target.value })}
      >
        <option value="">Nothing</option>
        {choices
          .filter((choice) => choice.type === draft.type)
          .map((choice) => (
            <option key={choice.path} value={choice.path}>
              {choice.path.split("/")[1]}: {choice.title} ({choice.status})
            </option>
          ))}
      </SelectField>
    </Labelled>
  </>
);
