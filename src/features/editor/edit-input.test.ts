/**
 * @file Tests for reading the form the editor posts. Every value comes from a browser, so what
 * matters is what is refused and what is ignored.
 */

import { describe, expect, it } from "vitest";

import { MAX_BODY_CHARS, parseEditForm } from "./edit-input";

const SHA = "a".repeat(40);
const PATH = "plans/example-project/2026-01-01-example.md";

/**
 * Makes a form with the fields of a good post, changed by some others.
 * @param over - Fields to set. A value of null leaves the field out.
 * @returns The form.
 */
const form = (over: Record<string, string | null | Blob> = {}): FormData => {
  const data = new FormData();
  const fields: Record<string, string | null | Blob> = {
    intent: "review",
    path: PATH,
    base: SHA,
    body: "\n# Example\n",
    "fm.title": "Example",
    "fm.status": "active",
    ...over,
  };
  for (const [name, value] of Object.entries(fields)) {
    if (value !== null) {
      data.set(name, value);
    }
  }
  return data;
};

/**
 * Reads a form that is expected to be refused.
 * @param over - Fields to set.
 * @returns Why it was refused, or null when it was not.
 */
const refusal = (over: Record<string, string | null | Blob>): string | null => {
  const parsed = parseEditForm(form(over));
  return parsed.ok ? null : parsed.problem;
};

describe("parseEditForm", () => {
  it("reads a good post", () => {
    expect(parseEditForm(form({ message: "Reword it" }))).toEqual({
      ok: true,
      value: {
        intent: "review",
        path: PATH,
        base: SHA,
        body: "\n# Example\n",
        message: "Reword it",
        changes: { title: "Example", status: "active" },
      },
    });
  });

  it("allows a save as well as a review", () => {
    expect(parseEditForm(form({ intent: "save" })).ok).toBe(true);
  });

  it.each([
    ["an unknown intent", { intent: "delete" }],
    ["no intent", { intent: null }],
    ["no path", { path: null }],
    ["a path that is not an entry", { path: "package.json" }],
    ["a path that climbs out", { path: "plans/../../README.md" }],
    ["a path with an encoded slash", { path: "plans/example-project%2f..%2fa.md" }],
    ["a path two levels down", { path: "plans/example-project/sub/a.md" }],
    ["no base", { base: null }],
    ["a base that is not a commit SHA", { base: "main" }],
    ["no body", { body: null }],
    ["a body that is too long", { body: "x".repeat(MAX_BODY_CHARS + 1) }],
    ["a message that is too long", { message: "x".repeat(4001) }],
    ["a front matter value that is too long", { "fm.title": "x".repeat(2001) }],
  ])("refuses %s", (_name, over) => {
    expect(refusal(over)).not.toBeNull();
  });

  it("refuses a file where text is expected", () => {
    expect(refusal({ body: new Blob(["x"]) })).not.toBeNull();
  });

  it("ignores a front matter field the type does not have, and a field it may not change", () => {
    const parsed = parseEditForm(
      form({
        "fm.kind": "reference",
        "fm.related": "[a]",
        "fm.project": "other",
        "fm.updated": "2020-01-01",
      }),
    );
    expect(parsed.ok && parsed.value.changes).toEqual({ title: "Example", status: "active" });
  });

  it("reads a doc's kind and related entries", () => {
    const parsed = parseEditForm(
      form({ path: "docs/example-project/notes.md", "fm.kind": "reference", "fm.related": "[a]" }),
    );
    expect(parsed.ok && parsed.value.changes).toMatchObject({ kind: "reference", related: "[a]" });
  });
});
