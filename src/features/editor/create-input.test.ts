/**
 * @file Tests for reading the form the New page posts. Every value comes from a browser, so what
 * matters is what is refused and how the values are read.
 */

import { describe, expect, it } from "vitest";

import { MAX_BODY_CHARS } from "./edit-input";
import { parseCreateForm } from "./create-input";

const SHA = "a".repeat(40);

/**
 * Makes a form with the fields of a good post, changed by some others.
 * @param over - Fields to set. A value of null leaves the field out.
 * @returns The form.
 */
const form = (over: Record<string, string | null | Blob> = {}): FormData => {
  const data = new FormData();
  const fields: Record<string, string | null | Blob> = {
    intent: "review",
    type: "plan",
    base: SHA,
    project: "alpha",
    title: "A new plan",
    body: "## Summary\n",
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
  const parsed = parseCreateForm(form(over));
  return parsed.ok ? null : parsed.problem;
};

describe("parseCreateForm", () => {
  it("reads a good post, with the defaults for what is left out", () => {
    expect(parseCreateForm(form())).toEqual({
      ok: true,
      value: {
        intent: "review",
        base: SHA,
        type: "plan",
        project: "alpha",
        newProject: false,
        title: "A new plan",
        status: "",
        kind: "",
        repos: [],
        supersedes: "",
        related: [],
        source: "",
        slug: "",
        body: "## Summary\n",
        message: "",
      },
    });
  });

  it("reads lists written as [a, b], a new project flag and the doc fields", () => {
    const parsed = parseCreateForm(
      form({
        type: "doc",
        kind: "decision",
        repos: "[example-owner/one, example-owner/two]",
        related: "[plans/alpha/2026-01-01-a.md]",
        newProject: "1",
        status: " outdated ",
        slug: " custom ",
      }),
    );
    expect(parsed.ok && parsed.value).toMatchObject({
      type: "doc",
      kind: "decision",
      repos: ["example-owner/one", "example-owner/two"],
      related: ["plans/alpha/2026-01-01-a.md"],
      newProject: true,
      status: "outdated",
      slug: "custom",
    });
  });

  it("treats anything but 1 as not a new project", () => {
    for (const value of ["", "0", "true", "yes"]) {
      const parsed = parseCreateForm(form({ newProject: value }));
      expect(parsed.ok && parsed.value.newProject).toBe(false);
    }
  });

  it.each([
    ["an unknown intent", { intent: "delete" }],
    ["no intent", { intent: null }],
    ["no type", { type: null }],
    ["a type that is neither", { type: "note" }],
    ["no base", { base: null }],
    ["a base that is not a commit SHA", { base: "main" }],
    ["no body", { body: null }],
    ["a body that is too long", { body: "x".repeat(MAX_BODY_CHARS + 1) }],
    ["no title", { title: null }],
    ["a title that is too long", { title: "x".repeat(301) }],
    ["a message that is too long", { message: "x".repeat(4001) }],
    ["a value that is too long", { source: "x".repeat(2001) }],
    [
      "too many repositories",
      { repos: `[${Array.from({ length: 21 }, (_, i) => `a/b${i}`).join(", ")}]` },
    ],
    [
      "too many related entries",
      { related: `[${Array.from({ length: 21 }, (_, i) => `p${i}`).join(", ")}]` },
    ],
  ])("refuses %s", (_name, over) => {
    expect(refusal(over)).not.toBeNull();
  });

  it("refuses a file where text is expected", () => {
    expect(refusal({ title: new Blob(["x"]) })).not.toBeNull();
  });
});
