/**
 * @file Tests for the New page's draft: which project is meant, what is said about a new project's
 * name, what the file will be called and what the text starts from.
 */

import { describe, expect, it } from "vitest";

import { templateFor } from "@/lib/authoring/templates";

import {
  NEW_PROJECT,
  defaultStatus,
  initialDraft,
  pathPreview,
  projectOf,
  projectProblem,
  withKind,
} from "./new-draft";

describe("initialDraft", () => {
  it("is a plan in the first project that starts from the plan template", () => {
    expect(initialDraft(["alpha", "beta"])).toMatchObject({
      type: "plan",
      projectChoice: "alpha",
      status: "draft",
      body: templateFor("plan", ""),
    });
  });

  it("asks for a new project when there is none yet", () => {
    expect(initialDraft([]).projectChoice).toBe(NEW_PROJECT);
  });
});

describe("projectOf", () => {
  it("is the chosen project, or the trimmed name typed for a new one", () => {
    expect(projectOf(initialDraft(["alpha"]))).toBe("alpha");
    expect(projectOf({ ...initialDraft([]), newProject: " delta " })).toBe("delta");
    expect(projectOf(initialDraft([]))).toBe("");
  });
});

describe("projectProblem", () => {
  const fresh = { ...initialDraft(["alpha"]), projectChoice: NEW_PROJECT };

  it("has nothing to say about an existing project or a name not typed yet", () => {
    expect(projectProblem(initialDraft(["alpha"]), ["alpha"])).toBeNull();
    expect(projectProblem(fresh, ["alpha"])).toBeNull();
  });

  it("accepts a kebab-case name that is not in use", () => {
    expect(projectProblem({ ...fresh, newProject: "delta-2" }, ["alpha"])).toBeNull();
  });

  it.each(["Delta", "my project", "-x", "x-", "a--b", "a/b", "../x"])("refuses %j", (name) => {
    expect(projectProblem({ ...fresh, newProject: name }, ["alpha"])).toContain("lower-case");
  });

  it("says when the project already exists", () => {
    expect(projectProblem({ ...fresh, newProject: "alpha" }, ["alpha"])).toContain(
      "already exists",
    );
  });
});

describe("pathPreview", () => {
  it("shows where a plan and a doc will go, from the title and today's date", () => {
    const plan = { ...initialDraft(["alpha"]), title: "A new plan" };
    expect(pathPreview(plan, "2026-01-02")).toBe("plans/alpha/2026-01-02-a-new-plan.md");
    expect(pathPreview({ ...plan, type: "doc" }, "2026-01-02")).toBe("docs/alpha/a-new-plan.md");
  });

  it("prefers a slug the user typed, and shows a placeholder for what is not known yet", () => {
    const draft = initialDraft(["alpha"]);
    expect(pathPreview({ ...draft, title: "A", slug: " custom " }, "2026-01-02")).toBe(
      "plans/alpha/2026-01-02-custom.md",
    );
    expect(pathPreview(initialDraft([]), "")).toBe("plans/<project>/<date>-<title>.md");
  });
});

describe("withKind", () => {
  it("swaps the template with the type while the text is untouched, and resets the type's choices", () => {
    const plan = {
      ...initialDraft(["alpha"]),
      supersedes: "plans/alpha/2026-01-01-a.md",
      status: "active",
    };
    const doc = withKind(plan, { type: "doc" });
    expect(doc).toMatchObject({ type: "doc", status: defaultStatus("doc"), supersedes: "" });
    expect(doc.body).toBe(templateFor("doc", "write-up"));
    expect(withKind(doc, { kind: "decision" }).body).toBe(templateFor("doc", "decision"));
  });

  it("never replaces text the user has changed", () => {
    const edited = { ...initialDraft(["alpha"]), body: "My own text.\n" };
    expect(withKind(edited, { type: "doc" }).body).toBe("My own text.\n");
    expect(withKind(edited, { type: "doc", kind: "decision" }).body).toBe("My own text.\n");
  });

  it("keeps the status and what it replaces when only the kind changes", () => {
    const doc = {
      ...withKind(initialDraft(["alpha"]), { type: "doc" }),
      status: "outdated",
      supersedes: "docs/alpha/a.md",
    };
    expect(withKind(doc, { kind: "reference" })).toMatchObject({
      status: "outdated",
      supersedes: "docs/alpha/a.md",
    });
  });

  it("clears the related entries when a doc becomes a plan", () => {
    const doc = {
      ...withKind(initialDraft(["alpha"]), { type: "doc" }),
      related: "[docs/alpha/a.md]",
    };
    expect(withKind(doc, { type: "plan" }).related).toBe("");
  });
});
