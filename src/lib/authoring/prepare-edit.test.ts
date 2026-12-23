/**
 * @file Tests for preparing the save of an edited entry: the lines that stay as they were, the
 * date and the row that change, and what is refused.
 */

import { describe, expect, it } from "vitest";

import { parseFrontMatter } from "@/lib/catalog/front-matter";
import { DOC_TEXT, EXAMPLE_REPO, INDEX_TEXT, PLAN_TEXT, fakeSecret } from "@/test/authoring";

import { badge } from "./index-rows";
import { prepareEdit, type EditInput } from "./prepare-edit";
import type { Ready } from "./result";

const PLAN_PATH = "plans/alpha/2026-03-01-third.md";
const base: EditInput = {
  path: PLAN_PATH,
  original: PLAN_TEXT,
  indexText: INDEX_TEXT,
  changes: {},
  body: PLAN_TEXT.slice(PLAN_TEXT.indexOf("\n# Third")),
  today: "2026-04-01",
};

/**
 * Prepares an edit that is expected to go ahead.
 * @param over - What differs from the base input.
 * @returns The ready result.
 */
const ready = (over: Partial<EditInput>): Ready => {
  const result = prepareEdit({ ...base, ...over });
  if (!result.ok) {
    throw new Error(`refused: ${JSON.stringify(result.problems)}`);
  }
  return result;
};

describe("prepareEdit", () => {
  it("changes the body, sets updated and touches no other front matter line", () => {
    const result = ready({ body: `${base.body}\nOne more line.\n` });
    const text = result.files[0]?.text ?? "";
    expect(text).toContain("status: active   # agreed\n");
    expect(text).toContain("reviewer: someone\n");
    expect(text).toContain("updated: 2026-04-01\n");
    expect(text.endsWith("One more line.\n")).toBe(true);
    expect(text.replace("updated: 2026-04-01", "updated: 2026-03-05")).toBe(
      `${PLAN_TEXT}\nOne more line.\n`.replace("\n\n\nOne", "\n\nOne"),
    );
  });

  it("commits the entry and its index row together, in that order", () => {
    const result = ready({ body: `${base.body}x\n` });
    expect(result.files.map((f) => f.path)).toEqual([PLAN_PATH, "INDEX.md"]);
    expect(result.files[1]?.text).toContain(
      `| ${badge("active")} | 2026-03-01 | 2026-04-01 | [Third plan](${PLAN_PATH}) |`,
    );
  });

  it("changes a status and shows it in the row", () => {
    const result = ready({ changes: { status: "done" } });
    expect(parseFrontMatter(result.files[0]?.text ?? "").status).toBe("done");
    expect(result.files[1]?.text).toContain(`| ${badge("done")} | 2026-03-01 | 2026-04-01 |`);
  });

  it("takes any status of the type, not only the next step", () => {
    expect(ready({ changes: { status: "draft" } }).ok).toBe(true);
    expect(
      prepareEdit({
        ...base,
        path: "docs/alpha/notes.md",
        original: DOC_TEXT,
        changes: { status: "outdated" },
        body: DOC_TEXT.slice(DOC_TEXT.indexOf("\n# Notes")),
      }).ok,
    ).toBe(true);
  });

  it("does not rewrite a line that the form sent unchanged", () => {
    const result = ready({
      changes: { title: "Third plan", status: "active", repos: `[${EXAMPLE_REPO}]` },
      body: `${base.body}x\n`,
    });
    expect(result.files[0]?.text).toContain("status: active   # agreed\n");
  });

  it("refuses a save that changes nothing, whatever the line endings", () => {
    const refused = prepareEdit({ ...base, body: base.body.replaceAll("\n", "\r\n").trimEnd() });
    expect(refused.ok).toBe(false);
    expect(!refused.ok && refused.reason).toBe("nothing-to-save");
  });

  it("counts a whitespace change as a real edit", () => {
    expect(prepareEdit({ ...base, body: `${base.body} ` }).ok).toBe(true);
  });

  it("refuses a status the type does not have", () => {
    const refused = prepareEdit({ ...base, changes: { status: "current" } });
    expect(!refused.ok && refused.reason).toBe("invalid");
    expect(!refused.ok && refused.problems[0]?.field).toBe("status");
  });

  it("refuses to change the fields that are fixed, including updated", () => {
    for (const key of ["project", "created", "updated"]) {
      const refused = prepareEdit({ ...base, changes: { [key]: "2026-01-01" } });
      expect(!refused.ok && refused.problems[0]?.message).toBe(`${key} cannot be changed`);
    }
  });

  it("refuses a file with no front matter, or a path that is not an entry", () => {
    expect(prepareEdit({ ...base, original: "# Only a body\n" }).ok).toBe(false);
    expect(prepareEdit({ ...base, path: "README.md" }).ok).toBe(false);
    expect(prepareEdit({ ...base, path: "plans/a/b/c.md" }).ok).toBe(false);
  });

  it("refuses an entry whose status its row cannot show, until the status is fixed", () => {
    const original = PLAN_TEXT.replace("status: active   # agreed", "status: wip");
    expect(prepareEdit({ ...base, original, body: `${base.body}x\n` }).ok).toBe(false);
    expect(
      prepareEdit({ ...base, original, changes: { status: "active" }, body: `${base.body}x\n` }).ok,
    ).toBe(true);
  });

  it("blocks a secret and never repeats it", () => {
    const secret = fakeSecret("ghp_", 36);
    const refused = prepareEdit({ ...base, body: `${base.body}${secret}\n` });
    expect(!refused.ok && refused.reason).toBe("secret");
    expect(JSON.stringify(refused)).not.toContain(secret);
  });

  it("warns without blocking, about an address and a reference that will not link", () => {
    const result = ready({ body: `${base.body}Write to jane@corp.test about PR 3.\n` });
    expect(result.warnings.map((w) => w.message)).toEqual([
      "email address j***@corp.test",
      '"PR 3" will not link, write #3 or owner/name#3',
    ]);
  });

  it("moves a doc's row when its updated date changes", () => {
    const result = ready({
      path: "docs/alpha/design.md",
      original: DOC_TEXT.replace("Notes", "Design"),
      body: "\n# Design\n\nChanged.\n",
    });
    const rows = (result.files[1]?.text ?? "")
      .split("\n")
      .filter((l) => l.includes("](docs/alpha/"));
    expect(rows[0]).toContain("[Design]");
    expect(rows).toHaveLength(2);
  });

  it("adds a row when the entry has none, so the drift report stays clean", () => {
    const result = ready({
      path: "docs/alpha/unlisted.md",
      original: DOC_TEXT,
      body: "\n# Notes\n\nChanged.\n",
    });
    expect(result.files[1]?.text).toContain("](docs/alpha/unlisted.md) |");
  });

  it("adds a missing key in its place and an empty body stays empty", () => {
    const original = "---\ntitle: A\nstatus: draft\n---\n";
    const result = prepareEdit({
      ...base,
      path: "plans/alpha/2026-01-01-first.md",
      original,
      changes: { repos: `[${EXAMPLE_REPO}]` },
      body: "",
    });
    expect(result.ok && result.files[0]?.text).toBe(
      `---\ntitle: A\nrepos: [${EXAMPLE_REPO}]\nstatus: draft\nupdated: 2026-04-01\n---\n`,
    );
  });
});
