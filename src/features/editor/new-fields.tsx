/**
 * @file The fields of the New page: what kind of entry, which project, its title and file name, and
 * the front matter a person chooses. Every value is a controlled input, so what the user typed is still
 * there after a review or a save that does not go through. A control that has to be posted under
 * another name than its own, such as the project, is posted from a hidden input.
 */

"use client";

import type { ReactElement } from "react";

import { SelectField } from "@/components/ui/select-field";
import { CARD, FIELD } from "@/components/ui/styles";

import type { ReplaceChoice } from "./load-new";
import { Labelled } from "./labelled";
import { NewChoices } from "./new-choices";
import {
  NEW_PROJECT,
  pathPreview,
  projectOf,
  projectProblem,
  withKind,
  type NewDraft,
} from "./new-draft";

/**
 * Renders the project choice, and the name of a new project.
 * @param props - The component's props.
 * @param props.draft - The draft.
 * @param props.projects - The projects that exist.
 * @param props.onChange - Called with the changes to make.
 * @returns The choice.
 */
const ProjectField = ({
  draft,
  projects,
  onChange,
}: {
  draft: NewDraft;
  projects: readonly string[];
  onChange: (change: Partial<NewDraft>) => void;
}): ReactElement => {
  const problem = projectProblem(draft, projects);
  const creating = draft.projectChoice === NEW_PROJECT;
  const folder = draft.type === "plan" ? "plans" : "docs";
  return (
    <>
      <input type="hidden" name="project" value={projectOf(draft)} />
      <input type="hidden" name="newProject" value={creating ? "1" : "0"} />
      <Labelled
        id="project"
        label="Project"
        hint="The folder it goes in, and its heading in the index."
      >
        <SelectField
          id="project"
          value={draft.projectChoice}
          onChange={(event) => onChange({ projectChoice: event.target.value })}
        >
          {projects.map((project) => (
            <option key={project} value={project}>
              {project}
            </option>
          ))}
          <option value={NEW_PROJECT}>New project...</option>
        </SelectField>
      </Labelled>
      {creating && (
        <Labelled
          id="new-project"
          label="Name of the new project"
          hint={
            problem ??
            `This creates the folder ${folder}/${projectOf(draft) || "<name>"}/ and a heading with that name in the index.`
          }
        >
          <input
            id="new-project"
            value={draft.newProject}
            onChange={(event) => onChange({ newProject: event.target.value })}
            className={FIELD}
            autoComplete="off"
            spellCheck={false}
            aria-invalid={problem !== null}
            aria-describedby="new-project-hint"
          />
        </Labelled>
      )}
    </>
  );
};

/**
 * Renders a text input that holds one of the draft's text values.
 * @param props - The component's props.
 * @param props.draft - The draft.
 * @param props.name - Which value, which is also the name the input is posted under.
 * @param props.onChange - Called with the changes to make.
 * @returns The input.
 */
const TextInput = ({
  draft,
  name,
  onChange,
}: {
  draft: NewDraft;
  name: "title" | "slug" | "repos" | "related" | "source";
  onChange: (change: Partial<NewDraft>) => void;
}): ReactElement => (
  <input
    id={name}
    name={name}
    value={draft[name]}
    onChange={(event) => onChange({ [name]: event.target.value })}
    className={FIELD}
    autoComplete="off"
    spellCheck={false}
    aria-describedby={`${name}-hint`}
  />
);

/**
 * Renders the fields.
 * @param props - The component's props.
 * @param props.draft - The draft.
 * @param props.projects - The projects that exist.
 * @param props.choices - Every plan and doc, for the choice of what this one replaces.
 * @param props.today - Today's date, which a plan's file name carries.
 * @param props.onChange - Called with the changes to make.
 * @returns The fields.
 * @example
 * <NewFields draft={draft} projects={projects} choices={choices} today="2026-01-02" onChange={update} />
 */
export const NewFields = ({
  draft,
  projects,
  choices,
  today,
  onChange,
}: {
  draft: NewDraft;
  projects: readonly string[];
  choices: readonly ReplaceChoice[];
  today: string;
  onChange: (change: Partial<NewDraft>) => void;
}): ReactElement => (
  <fieldset className={`${CARD} grid gap-4 p-5 sm:grid-cols-2`}>
    <legend className="sr-only">The new entry</legend>
    <Labelled
      id="type"
      label="Type"
      hint="A plan is a proposal to carry out. A doc is anything else worth keeping."
    >
      <SelectField
        id="type"
        name="type"
        value={draft.type}
        onChange={(event) =>
          onChange(withKind(draft, { type: event.target.value === "doc" ? "doc" : "plan" }))
        }
      >
        <option value="plan">Plan</option>
        <option value="doc">Doc</option>
      </SelectField>
    </Labelled>
    <ProjectField draft={draft} projects={projects} onChange={onChange} />
    <Labelled
      id="title"
      label="Title"
      wide
      hint="The name shown in lists and the index. The first heading of the text is made from it."
    >
      <TextInput draft={draft} name="title" onChange={onChange} />
    </Labelled>
    <Labelled
      id="slug"
      label="File name (optional)"
      hint="Lower-case words joined by hyphens. Left empty, it is made from the title."
    >
      <TextInput draft={draft} name="slug" onChange={onChange} />
    </Labelled>
    <div className="flex flex-col gap-1">
      <p className="text-sm font-medium">The file will be</p>
      <code className="rounded-xl border border-line bg-raised px-3 py-2 text-sm break-all">
        {pathPreview(draft, today)}
      </code>
    </div>
    <NewChoices draft={draft} choices={choices} onChange={onChange} />
    <Labelled
      id="repos"
      label="Repositories"
      hint="A list such as [owner/name]. A bare #123 in the text links to the only one listed."
    >
      <TextInput draft={draft} name="repos" onChange={onChange} />
    </Labelled>
    {draft.type === "doc" && (
      <Labelled
        id="related"
        label="Related (optional)"
        hint="Paths of plans or docs that go with this one, as [path, ...]."
      >
        <TextInput draft={draft} name="related" onChange={onChange} />
      </Labelled>
    )}
    <Labelled
      id="source"
      label="Source (optional)"
      hint="Where another copy lives, such as a Confluence page. Shown in the details and used for nothing else."
    >
      <TextInput draft={draft} name="source" onChange={onChange} />
    </Labelled>
  </fieldset>
);
