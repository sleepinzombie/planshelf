/**
 * @file The fields for the front matter of an entry: the ones a person may change as inputs, and the
 * ones that stay fixed as plain text. Every value is a controlled input, so what the user typed is
 * still there after a save that does not go through.
 */

"use client";

import type { ReactElement } from "react";

import { SelectField } from "@/components/ui/select-field";
import { CARD, FIELD } from "@/components/ui/styles";
import { DOC_KINDS, type EntryType } from "@/lib/catalog/entries";
import { STATUSES } from "@/lib/authoring/fields";

const LABELS: Record<string, string> = {
  title: "Title",
  status: "Status",
  kind: "Kind",
  repos: "Repositories",
  supersedes: "Replaces (a note only)",
  related: "Related",
  source: "Source",
};

const HINTS: Record<string, string> = {
  repos: "A list such as [owner/name]. A bare #123 in the text links to the only one listed.",
  supersedes:
    "The path of the entry this one replaces. Only recorded: the older entry is not changed.",
  related: "A list of paths of related plans or docs.",
  source: "Where another copy lives.",
};

/**
 * Lists what a drop-down offers. A value the file has that is not one of the choices is kept as a
 * choice, so opening the editor never changes it on its own, and the save refuses it until it is
 * changed.
 * @param choices - The values the type allows.
 * @param current - The field's current value.
 * @returns The choices, with the current value first when it is not among them.
 */
const options = (choices: readonly string[], current: string): string[] =>
  current === "" || choices.includes(current) ? [...choices] : [current, ...choices];

/**
 * Renders one field.
 * @param props - The component's props.
 * @param props.name - The front matter key.
 * @param props.type - Whether the entry is a plan or a doc.
 * @param props.value - The field's current value.
 * @param props.onChange - Called with the new value.
 * @returns The labelled field.
 */
const Field = ({
  name,
  type,
  value,
  onChange,
}: {
  name: string;
  type: EntryType;
  value: string;
  onChange: (value: string) => void;
}): ReactElement => {
  const id = `fm-${name}`;
  const hint = HINTS[name];
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {LABELS[name]}
      </label>
      {name === "status" || name === "kind" ? (
        <SelectField
          id={id}
          name={`fm.${name}`}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        >
          {options(name === "status" ? STATUSES[type] : DOC_KINDS, value).map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </SelectField>
      ) : (
        <input
          id={id}
          name={`fm.${name}`}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={FIELD}
          autoComplete="off"
          spellCheck={false}
          aria-describedby={hint ? `${id}-hint` : undefined}
        />
      )}
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      )}
    </div>
  );
};

/**
 * Renders the front matter fields.
 * @param props - The component's props.
 * @param props.type - Whether the entry is a plan or a doc, which decides the fields.
 * @param props.keys - The keys a person may change, in the order to show them.
 * @param props.values - The current values, by key.
 * @param props.onChange - Called with a key and its new value.
 * @returns The fields.
 * @example
 * <FrontMatterFields type="plan" keys={["title", "status"]} values={values} onChange={set} />
 */
export const FrontMatterFields = ({
  type,
  keys,
  values,
  onChange,
}: {
  type: EntryType;
  keys: readonly string[];
  values: Readonly<Record<string, string>>;
  onChange: (key: string, value: string) => void;
}): ReactElement => (
  <fieldset className={`${CARD} grid gap-4 p-5 sm:grid-cols-2`}>
    <legend className="sr-only">Front matter</legend>
    {keys.map((key) => (
      <div key={key} className={key === "title" ? "sm:col-span-2" : ""}>
        <Field
          name={key}
          type={type}
          value={values[key] ?? ""}
          onChange={(value) => onChange(key, value)}
        />
      </div>
    ))}
  </fieldset>
);
