/**
 * @file Reads what the New page's form posted. Every value comes from a browser, so each is checked
 * for its shape and size here before anything uses it, and the checks of what a value means are left
 * to the authoring rules, which run again on the server whatever the form showed.
 */

import { parseFlowList } from "@/lib/catalog/front-matter";
import { OBJECT_SHA } from "@/lib/github/reader/http";

import { MAX_BODY_CHARS } from "./edit-input";

// A front matter value is one line, so these are generous.
const MAX_TITLE_CHARS = 300;
const MAX_VALUE_CHARS = 2000;
const MAX_LIST_ITEMS = 20;
const MAX_MESSAGE_CHARS = 4000;

/** What the form asks for. */
export type CreateRequest = {
  /** Show the changes, or make the commit. */
  intent: "review" | "save";
  /** The head commit the page was loaded at. */
  base: string;
  type: "plan" | "doc";
  /** The project folder, existing or new. */
  project: string;
  /** Whether the user chose to start a project that does not exist yet. */
  newProject: boolean;
  title: string;
  /** Empty when the form did not choose one, which means the default for the type. */
  status: string;
  /** A doc's kind. Ignored for a plan. */
  kind: string;
  repos: string[];
  /** The path of the entry this one replaces, or empty. */
  supersedes: string;
  related: string[];
  source: string;
  /** The file name's slug, or empty to make one from the title. */
  slug: string;
  body: string;
  message: string;
};

/** The outcome of reading the form. */
export type ParsedCreate = { ok: true; value: CreateRequest } | { ok: false; problem: string };

/**
 * Reads a text field.
 * @param form - The posted form.
 * @param name - The field's name.
 * @returns The text, or null when the field is missing or is not text, such as an uploaded file.
 */
const text = (form: FormData, name: string): string | null => {
  const value = form.get(name);
  return typeof value === "string" ? value : null;
};

/**
 * Reads a list written as `[a, b]`, or null when it has too many items.
 * @param value - The field's text.
 * @returns The items, or null.
 */
const list = (value: string): string[] | null => {
  const items = parseFlowList(value);
  return items.length > MAX_LIST_ITEMS ? null : items;
};

/**
 * Reads the form that the New page posts.
 * @param form - The posted form.
 * @returns The request, or the reason it is refused.
 * @example
 * const parsed = parseCreateForm(form);
 * if (!parsed.ok) return failed("invalid", [parsed.problem]);
 */
export const parseCreateForm = (form: FormData): ParsedCreate => {
  const intent = text(form, "intent");
  const type = text(form, "type");
  const base = text(form, "base");
  const body = text(form, "body");
  const title = text(form, "title");
  if (intent !== "review" && intent !== "save") {
    return { ok: false, problem: "The form did not say whether to review or to save." };
  }
  if (type !== "plan" && type !== "doc") {
    return { ok: false, problem: "Choose a plan or a doc." };
  }
  if (base === null || !OBJECT_SHA.test(base)) {
    return { ok: false, problem: "The form does not say which version it started from." };
  }
  if (body === null || body.length > MAX_BODY_CHARS) {
    return { ok: false, problem: "The text is missing or too long." };
  }
  if (title === null || title.length > MAX_TITLE_CHARS) {
    return { ok: false, problem: "The title is missing or too long." };
  }
  const message = text(form, "message") ?? "";
  const repos = list(text(form, "repos") ?? "");
  const related = list(text(form, "related") ?? "");
  const others = ["project", "status", "kind", "supersedes", "source", "slug"].map(
    (name) => text(form, name) ?? "",
  );
  if (message.length > MAX_MESSAGE_CHARS) {
    return { ok: false, problem: "The commit message is too long." };
  }
  if (repos === null || related === null) {
    return { ok: false, problem: `A list can have at most ${MAX_LIST_ITEMS} items.` };
  }
  if (others.some((value) => value.length > MAX_VALUE_CHARS)) {
    return { ok: false, problem: "A value is too long." };
  }
  const [project = "", status = "", kind = "", supersedes = "", source = "", slug = ""] = others;
  return {
    ok: true,
    value: {
      intent,
      base,
      type,
      project: project.trim(),
      newProject: text(form, "newProject") === "1",
      title,
      status: status.trim(),
      kind: kind.trim(),
      repos,
      supersedes: supersedes.trim(),
      related,
      source,
      slug: slug.trim(),
      body,
      message,
    },
  };
};
