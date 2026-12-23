/**
 * @file Reads what the editor form posted. Every value comes from a browser, so each is checked for
 * its shape and size here before anything uses it, and a field the editor did not offer is ignored.
 */

import { locateEntry } from "@/lib/catalog/entries";
import { EDITABLE_KEYS } from "@/lib/authoring/fields";
import { OBJECT_SHA } from "@/lib/github/reader/http";
import { parseViewPath } from "@/lib/navigation/paths";

/** The most characters of body that are accepted, which keeps the file under what the writer allows. */
export const MAX_BODY_CHARS = 900_000;
// A front matter value is one line, so this is generous.
const MAX_VALUE_CHARS = 2000;
const MAX_MESSAGE_CHARS = 4000;

/** What the form asks for. */
export type EditRequest = {
  /** Show the changes, or make the commit. */
  intent: "review" | "save";
  /** The entry's path, which has the shape of a plan or a doc. */
  path: string;
  /** The head commit the editor was loaded at. */
  base: string;
  /** Everything after the front matter, as edited. */
  body: string;
  /** The commit message, or empty to use the default. */
  message: string;
  /** The values of the front matter fields, by key. */
  changes: Record<string, string>;
};

/** The outcome of reading the form. */
export type ParsedEdit = { ok: true; value: EditRequest } | { ok: false; problem: string };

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
 * Reads the form that the editor posts.
 * @param form - The posted form.
 * @returns The request, or the reason it is refused.
 * @example
 * const parsed = parseEditForm(form);
 * if (!parsed.ok) return failed(parsed.problem);
 */
export const parseEditForm = (form: FormData): ParsedEdit => {
  const intent = text(form, "intent");
  const path = text(form, "path");
  const base = text(form, "base");
  const body = text(form, "body");
  const location = path === null ? null : locateEntry(path);
  if (intent !== "review" && intent !== "save") {
    return { ok: false, problem: "The form did not say whether to review or to save." };
  }
  if (path === null || location === null || parseViewPath(path.split("/")) !== path) {
    return { ok: false, problem: "That is not a plan or a doc." };
  }
  if (base === null || !OBJECT_SHA.test(base)) {
    return { ok: false, problem: "The form does not say which version it started from." };
  }
  if (body === null || body.length > MAX_BODY_CHARS) {
    return { ok: false, problem: "The text is missing or too long." };
  }
  const message = text(form, "message") ?? "";
  if (message.length > MAX_MESSAGE_CHARS) {
    return { ok: false, problem: "The commit message is too long." };
  }
  const changes: Record<string, string> = {};
  for (const key of EDITABLE_KEYS[location.type]) {
    const value = text(form, `fm.${key}`);
    if (value !== null) {
      if (value.length > MAX_VALUE_CHARS) {
        return { ok: false, problem: `${key} is too long.` };
      }
      changes[key] = value;
    }
  }
  return { ok: true, value: { intent, path, base, body, message, changes } };
};
