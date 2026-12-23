/**
 * @file Tests for preparing a new plan or doc: what is written, where the row goes, replacing an
 * older entry, and what is refused.
 */

import { describe, expect, it } from "vitest";

import { EXAMPLE_REPO, EXISTING_PATHS, INDEX_TEXT, PLAN_TEXT, fakeSecret } from "@/test/authoring";

import { badge } from "./index-rows";
import { listProjects, prepareCreate, type CreateInput } from "./prepare-create";
import type { Ready } from "./result";

const base: CreateInput = {
  type: "plan",
  project: "alpha",
  title: "A new plan",
  repos: [EXAMPLE_REPO],
  body: "Text of the plan.",
  indexText: INDEX_TEXT,
  existingPaths: EXISTING_PATHS,
  allowNewProject: false,
  today: "2026-04-01",
};

/**
 * Prepares a new entry that is expected to go ahead.
 * @param over - What differs from the base input.
 * @returns The ready result.
 */
const ready = (over: Partial<CreateInput> = {}): Ready => {
  const result = prepareCreate({ ...base, ...over });
  if (!result.ok) {
    throw new Error(`refused: ${JSON.stringify(result.problems)}`);
  }
  return result;
};

describe("prepareCreate", () => {
  it("writes a plan with its front matter in order and an empty value left bare", () => {
    const result = ready();
    expect(result.path).toBe("plans/alpha/2026-04-01-a-new-plan.md");
    expect(result.files[0]?.text).toBe(
      `---\ntitle: A new plan\nproject: alpha\nrepos: [${EXAMPLE_REPO}]\nstatus: draft\ncreated: 2026-04-01\nupdated: 2026-04-01\nsupersedes:\nsource:\n---\n\n# A new plan\n\nText of the plan.\n`,
    );
    expect(result.files[1]?.text).toContain(
      `| ${badge("draft")} | 2026-04-01 | 2026-04-01 | [A new plan](plans/alpha/2026-04-01-a-new-plan.md) |`,
    );
  });

  it("writes a doc with its kind, related entries and no date in the name", () => {
    const result = ready({
      type: "doc",
      title: "How it works",
      kind: "reference",
      related: ["plans/alpha/2026-03-01-third.md"],
      body: "# How it works\n\nDetails.\n",
    });
    expect(result.path).toBe("docs/alpha/how-it-works.md");
    expect(result.files[0]?.text).toBe(
      `---\ntitle: How it works\nproject: alpha\nrepos: [${EXAMPLE_REPO}]\nkind: reference\nstatus: current\ncreated: 2026-04-01\nupdated: 2026-04-01\nsupersedes:\nrelated: [plans/alpha/2026-03-01-third.md]\nsource:\n---\n\n# How it works\n\nDetails.\n`,
    );
    expect(result.files[1]?.text).toContain(`| ${badge("current")} | reference | 2026-04-01 |`);
  });

  it("keeps a heading the body already has, and trims blank lines around it", () => {
    expect(ready({ body: "\n\n# Own heading\n\nText.\n\n\n" }).files[0]?.text).toMatch(
      /---\n\n# Own heading\n\nText\.\n$/,
    );
  });

  it("uses the slug and the status it is given", () => {
    const result = ready({ slug: "custom-slug", status: "active" });
    expect(result.path).toBe("plans/alpha/2026-04-01-custom-slug.md");
    expect(result.files[0]?.text).toContain("status: active\n");
  });

  it("leaves the rest of the index as it was", () => {
    const result = ready();
    const kept = (result.files[1]?.text ?? "").split("\n").filter((l) => !l.includes("a-new-plan"));
    expect(kept).toEqual(INDEX_TEXT.split("\n"));
  });

  describe("a project", () => {
    it("must exist, unless the user chose a new one on purpose", () => {
      const refused = prepareCreate({ ...base, project: "delta" });
      expect(!refused.ok && refused.problems[0]?.field).toBe("project");
      const result = ready({ project: "delta", allowNewProject: true });
      expect(result.files[1]?.text).toContain("## delta\n");
    });

    it("must be kebab-case", () => {
      expect(prepareCreate({ ...base, project: "Delta Project", allowNewProject: true }).ok).toBe(
        false,
      );
    });
  });

  describe("replacing an entry", () => {
    const supersededText = PLAN_TEXT;
    const input: Partial<CreateInput> = {
      supersedes: "plans/alpha/2026-03-01-third.md",
      supersededText,
    };

    it("commits the new entry, the index and the old entry together", () => {
      const result = ready(input);
      expect(result.files.map((f) => f.path)).toEqual([
        "plans/alpha/2026-04-01-a-new-plan.md",
        "INDEX.md",
        "plans/alpha/2026-03-01-third.md",
      ]);
      expect(result.files[0]?.text).toContain("supersedes: plans/alpha/2026-03-01-third.md\n");
      expect(result.files[1]?.text).toContain(
        `| ${badge("abandoned")} | 2026-03-01 | 2026-04-01 | [Third plan]`,
      );
      const old = result.files[2]?.text ?? "";
      expect(old).toContain("status: abandoned\n");
      expect(old).toContain("updated: 2026-04-01\n");
      expect(old).toContain("reviewer: someone\n");
    });

    it("archives a doc rather than abandoning it", () => {
      const result = ready({
        type: "doc",
        title: "Newer notes",
        supersedes: "docs/alpha/notes.md",
        supersededText: "---\ntitle: Notes\nstatus: current\n---\n",
      });
      expect(result.files[1]?.text).toContain(
        `| ${badge("archived")} | reference | 2026-04-01 | [Notes]`,
      );
      expect(result.files[2]?.text).toContain("status: archived\n");
    });

    it("must be an existing entry of the same type", () => {
      expect(prepareCreate({ ...base, ...input, supersedes: "plans/alpha/none.md" }).ok).toBe(
        false,
      );
      expect(prepareCreate({ ...base, ...input, supersedes: "docs/alpha/notes.md" }).ok).toBe(
        false,
      );
      expect(prepareCreate({ ...base, supersedes: input.supersedes }).ok).toBe(false);
    });
  });

  describe("refusals", () => {
    it("refuses a path that already exists", () => {
      const refused = prepareCreate({ ...base, slug: "third", today: "2026-03-01" });
      expect(!refused.ok && refused.problems[0]?.message).toContain("already exists");
    });

    it("refuses a title that gives no slug until one is chosen", () => {
      const refused = prepareCreate({ ...base, title: "日本語" });
      expect(!refused.ok && refused.problems[0]?.field).toBe("slug");
      expect(ready({ title: "日本語", slug: "japanese" }).ok).toBe(true);
    });

    it("refuses related entries on a plan, and related paths that do not exist", () => {
      expect(prepareCreate({ ...base, related: ["docs/alpha/notes.md"] }).ok).toBe(false);
      expect(prepareCreate({ ...base, type: "doc", related: ["docs/alpha/none.md"] }).ok).toBe(
        false,
      );
    });

    it("refuses a status or kind its type does not have", () => {
      expect(prepareCreate({ ...base, status: "current" }).ok).toBe(false);
      expect(prepareCreate({ ...base, type: "doc", kind: "essay" }).ok).toBe(false);
    });

    it("blocks a secret in the body or the title", () => {
      const secret = fakeSecret("ghp_", 36);
      for (const over of [{ body: secret }, { source: secret }]) {
        const refused = prepareCreate({ ...base, ...over });
        expect(!refused.ok && refused.reason).toBe("secret");
      }
    });
  });
});

describe("listProjects", () => {
  it("lists each project once, from plans and docs, sorted", () => {
    expect(listProjects(EXISTING_PATHS)).toEqual(["alpha", "beta", "gamma"]);
  });
});
