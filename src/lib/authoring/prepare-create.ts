/**
 * @file Prepares a new plan or doc the way `scripts/add-plan` files one: the front matter, the
 * file's path, its index row, and, when it replaces an older entry, that entry's new status in its
 * file and its row. Everything goes in one commit, so a file and its row are never out of step.
 */

import { locateEntry, type EntryType } from "@/lib/catalog/entries";
import type { FrontMatter } from "@/lib/catalog/front-matter";
import { INDEX_PATH } from "@/lib/catalog/index-file";

import { joinDocument, normaliseNewlines, splitDocument } from "./document";
import {
  editLines,
  formatFlowList,
  renderFrontMatter,
  validateFields,
  type Problem,
} from "./fields";
import { addIndexRow, indexRow, retireIndexRow } from "./index-rows";
import { invalid, secretFound, type FileChange, type Prepared } from "./result";
import { referenceWarnings, scanText } from "./scan";
import { KEBAB, entryPath, slugify } from "./slug";

/** What the New page hands over. */
export type CreateInput = {
  type: EntryType;
  /** The project folder. */
  project: string;
  title: string;
  /** Defaults to draft for a plan and current for a doc. */
  status?: string;
  /** A doc's kind. Defaults to write-up. A plan has none. */
  kind?: string;
  /** The repositories the entry touches, as `owner/name`. */
  repos: string[];
  /** The path of the entry of the same type this one replaces. */
  supersedes?: string;
  /** A doc's related entries, by path. */
  related?: string[];
  /** Where another copy lives. */
  source?: string;
  /** Defaults to one made from the title. */
  slug?: string;
  /** The text below the front matter. */
  body: string;
  /** The index file as it is now. */
  indexText: string;
  /** Every path in the repository, to check collisions, related paths and the replaced entry. */
  existingPaths: ReadonlySet<string>;
  /** The replaced entry's file, which the caller has loaded. Needed when `supersedes` is set. */
  supersededText?: string;
  /** Whether the user chose, on purpose, to start a project that does not exist yet. */
  allowNewProject: boolean;
  /** Today's date in the owner's time zone, as `YYYY-MM-DD`. */
  today: string;
};

const RETIRED: Record<EntryType, string> = { plan: "abandoned", doc: "archived" };

/**
 * Lists the projects that have at least one entry, for the choice on the New page.
 * @param paths - Every path in the repository.
 * @returns The project names, sorted.
 * @example
 * listProjects(["plans/beta/2026-01-01-a.md", "docs/alpha/b.md", "README.md"]); // ["alpha", "beta"]
 */
export const listProjects = (paths: Iterable<string>): string[] => {
  const projects = new Set<string>();
  for (const path of paths) {
    const location = locateEntry(path);
    if (location) {
      projects.add(location.project);
    }
  }
  return [...projects].sort();
};

/**
 * Finds the first heading of a body, outside code fences.
 * @param body - The text below the front matter.
 * @returns The heading text, or null when there is none.
 */
const firstHeading = (body: string): string | null => {
  let inCode = false;
  for (const line of body.split("\n")) {
    if (line.startsWith("```")) {
      inCode = !inCode;
    } else if (!inCode && line.startsWith("# ")) {
      return line.slice(2).trim();
    }
  }
  return null;
};

/**
 * Collects what is wrong with the choices before anything is built.
 * @param input - The input.
 * @param slug - The slug that will be used.
 * @param path - The path the entry would have.
 * @returns The problems.
 */
const checkChoices = (input: CreateInput, slug: string, path: string): Problem[] => {
  const problems = validateFields(input.type, {
    title: input.title,
    project: input.project,
    repos: formatFlowList(input.repos),
    ...(input.status === undefined ? {} : { status: input.status }),
    ...(input.type === "doc" && input.kind !== undefined ? { kind: input.kind } : {}),
    supersedes: input.supersedes ?? "",
    ...(input.type === "doc" ? { related: formatFlowList(input.related ?? []) } : {}),
    source: input.source ?? "",
  });
  /**
   * Records one problem.
   * @param field - The key it is about.
   * @param message - What is wrong.
   * @returns Nothing.
   */
  const add = (field: string, message: string): void => void problems.push({ field, message });
  if (!KEBAB.test(slug)) {
    add("slug", "slug must be kebab-case");
  }
  if (input.type === "plan" && (input.related?.length ?? 0) > 0) {
    add("related", "related is only for docs");
  }
  if (input.existingPaths.has(path)) {
    add("slug", `${path} already exists, so choose another slug or edit that entry instead`);
  }
  if (!input.allowNewProject && !listProjects(input.existingPaths).includes(input.project)) {
    add("project", "that project does not exist yet, so choose it as a new project");
  }
  for (const related of input.related ?? []) {
    if (!input.existingPaths.has(related)) {
      add("related", `${related} is not an entry in the repository`);
    }
  }
  const { supersedes } = input;
  if (supersedes) {
    const same = locateEntry(supersedes)?.type === input.type;
    if (!same || !input.existingPaths.has(supersedes)) {
      add("supersedes", `supersedes must be an existing ${input.type} of the same type`);
    } else if (input.supersededText === undefined || !splitDocument(input.supersededText)) {
      add("supersedes", `${supersedes} has no front matter to update`);
    }
  }
  return problems;
};

/**
 * Prepares a new entry, with its index row and the replaced entry's change if there is one.
 * @param input - The choices, the body and the repository's state.
 * @returns The files to commit, or the reason for refusing.
 * @example
 * prepareCreate({ type: "plan", project: "alpha", title: "A plan", repos: [], body: "Text.", ... });
 */
export const prepareCreate = (input: CreateInput): Prepared => {
  const { type, today } = input;
  const slug = input.slug ?? slugify(input.title);
  const path = entryPath(type, input.project, slug, today);
  const problems = checkChoices(input, slug, path);
  if (problems.length > 0) {
    return invalid(problems);
  }

  const fields: FrontMatter = {
    title: input.title.trim(),
    project: input.project,
    repos: formatFlowList(input.repos),
    status: input.status ?? (type === "plan" ? "draft" : "current"),
    created: today,
    updated: today,
    supersedes: input.supersedes ?? "",
    source: (input.source ?? "").trim(),
    ...(type === "doc"
      ? {
          kind: input.kind ?? "write-up",
          related: (input.related ?? []).length > 0 ? formatFlowList(input.related ?? []) : "",
        }
      : {}),
  };
  const trimmed = normaliseNewlines(input.body).replace(/^\n+|\n+$/g, "");
  const body = `${firstHeading(trimmed) ? "" : `# ${fields.title}\n\n`}${trimmed}\n`;
  const text = `${renderFrontMatter(type, fields)}\n${body}`;

  const scan = scanText(text);
  if (scan.blocking.length > 0) {
    return secretFound(scan.blocking);
  }

  let indexText = input.indexText;
  const files: FileChange[] = [
    { path, text },
    { path: INDEX_PATH, text: "" },
  ];
  if (input.supersedes && input.supersededText !== undefined) {
    const old = splitDocument(normaliseNewlines(input.supersededText));
    const retired = retireIndexRow(indexText, input.supersedes, RETIRED[type], today);
    if (!old || retired === null) {
      return invalid([
        { field: "supersedes", message: `${INDEX_PATH} has no row for ${input.supersedes}` },
      ]);
    }
    indexText = retired;
    files.push({
      path: input.supersedes,
      text: joinDocument({
        lines: editLines(type, old.lines, { status: RETIRED[type], updated: today }),
        body: old.body,
      }),
    });
  }
  files[1] = {
    path: INDEX_PATH,
    text: addIndexRow(indexText, input.project, indexRow(type, fields, path), type),
  };
  return {
    ok: true,
    path,
    files,
    warnings: [...scan.warnings, ...referenceWarnings(text, input.repos)],
  };
};
