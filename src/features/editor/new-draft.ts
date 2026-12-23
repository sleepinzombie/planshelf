/**
 * @file What the New page's form holds while the user fills it in, and the small decisions that
 * depend on it: which project is meant, whether a new project's name is usable, what the file will be
 * called, and what the text starts from when the type changes. It is plain data and plain functions, so
 * what the form does can be tested without a browser.
 */

import { KEBAB, entryPath, slugify } from "@/lib/authoring/slug";
import { templateFor } from "@/lib/authoring/templates";
import type { EntryType } from "@/lib/catalog/entries";

/** The value of the project choice that means a project that does not exist yet. */
export const NEW_PROJECT = "__new__";

/** Everything the user can change on the New page. */
export type NewDraft = {
  type: EntryType;
  /** An existing project's name, or {@link NEW_PROJECT}. */
  projectChoice: string;
  /** The name typed for a new project. */
  newProject: string;
  title: string;
  /** The file name's slug, or empty to make one from the title. */
  slug: string;
  status: string;
  kind: string;
  repos: string;
  /** The path of the entry this one replaces, or empty. */
  supersedes: string;
  related: string;
  source: string;
  body: string;
};

/**
 * The status a new entry has until the user chooses another.
 * @param type - Plan or doc.
 * @returns `draft` for a plan and `current` for a doc.
 */
export const defaultStatus = (type: EntryType): string => (type === "plan" ? "draft" : "current");

/**
 * The draft the page opens with: a plan in the first project, starting from the plan template.
 * @param projects - The projects that exist, sorted.
 * @returns The draft.
 * @example
 * initialDraft(["alpha", "beta"]).projectChoice; // "alpha"
 */
export const initialDraft = (projects: readonly string[]): NewDraft => ({
  type: "plan",
  projectChoice: projects[0] ?? NEW_PROJECT,
  newProject: "",
  title: "",
  slug: "",
  status: defaultStatus("plan"),
  kind: "write-up",
  repos: "",
  supersedes: "",
  related: "",
  source: "",
  body: templateFor("plan", ""),
});

/**
 * Tells which project the draft is for.
 * @param draft - The draft.
 * @returns The project's name, which is empty until a new project has been named.
 */
export const projectOf = (draft: NewDraft): string =>
  draft.projectChoice === NEW_PROJECT ? draft.newProject.trim() : draft.projectChoice;

/**
 * Says what is wrong with a new project's name, so the form can say so before anything is sent.
 * Choosing an existing project has nothing to check.
 * @param draft - The draft.
 * @param projects - The projects that exist.
 * @returns What is wrong, or null.
 * @example
 * projectProblem({ ...draft, projectChoice: NEW_PROJECT, newProject: "Bad Name" }, []); // "..."
 */
export const projectProblem = (draft: NewDraft, projects: readonly string[]): string | null => {
  if (draft.projectChoice !== NEW_PROJECT || draft.newProject.trim() === "") {
    return null;
  }
  const name = draft.newProject.trim();
  if (!KEBAB.test(name)) {
    return "Use lower-case letters and digits, joined by single hyphens, such as my-project.";
  }
  return projects.includes(name)
    ? "That project already exists. Choose it from the list instead."
    : null;
};

/**
 * Works out the path the entry will have, so the user sees where it will go. A part that is not
 * known yet is shown as a placeholder.
 * @param draft - The draft.
 * @param today - Today's date in the owner's time zone, which a plan's name carries.
 * @returns The path.
 * @example
 * pathPreview(initialDraft(["alpha"]), "2026-01-02"); // "plans/alpha/2026-01-02-<title>.md"
 */
export const pathPreview = (draft: NewDraft, today: string): string =>
  entryPath(
    draft.type,
    projectOf(draft) || "<project>",
    draft.slug.trim() || slugify(draft.title) || "<title>",
    today || "<date>",
  );

/**
 * Changes the type or the kind. What the text starts from follows it, but only while the text is
 * still the template, so nothing the user wrote is replaced. The status goes back to the default of
 * the type, and what the entry replaces is cleared, because it has to be of the same type.
 * @param draft - The draft before.
 * @param change - What to change.
 * @param change.type - The new type, if it changes.
 * @param change.kind - The new kind, if it changes.
 * @returns The draft after.
 * @example
 * withKind(initialDraft([]), { type: "doc" }).status; // "current"
 */
export const withKind = (
  draft: NewDraft,
  change: { type?: EntryType; kind?: string },
): NewDraft => {
  const type = change.type ?? draft.type;
  const kind = change.kind ?? draft.kind;
  const untouched = draft.body === templateFor(draft.type, draft.kind);
  const typeChanged = type !== draft.type;
  return {
    ...draft,
    type,
    kind,
    body: untouched ? templateFor(type, kind) : draft.body,
    status: typeChanged ? defaultStatus(type) : draft.status,
    supersedes: typeChanged ? "" : draft.supersedes,
    related: typeChanged && type === "plan" ? "" : draft.related,
  };
};
