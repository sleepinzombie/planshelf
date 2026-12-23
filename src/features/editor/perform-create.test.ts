/**
 * @file Tests for doing what the New page's form asks for, against a made-up repository and a
 * made-up writer: the review, the save, the checks before either, and what each kind of failure
 * becomes.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

import { DOC_TEXT, INDEX_TEXT, PLAN_TEXT, fakeSecret } from "@/test/authoring";

import type { CreateRequest } from "./create-input";
import { performCreate } from "./perform-create";

const mocks = vi.hoisted(() => ({ openSnapshot: vi.fn(), commit: vi.fn(), writeConfig: vi.fn() }));

vi.mock("@/lib/github/repository", () => ({
  openSnapshot: mocks.openSnapshot,
  /**
   * A made-up writer.
   * @returns The writer.
   */
  getWriter: () => ({ commit: mocks.commit }),
}));
vi.mock("@/lib/github/write/config", () => ({ getWriteConfig: mocks.writeConfig }));

const HEAD = "a".repeat(40);
const TOKEN = "ghu_madeUpUserToken";
const OLD = "plans/alpha/2026-03-01-third.md";

const request: CreateRequest = {
  intent: "review",
  base: HEAD,
  type: "plan",
  project: "alpha",
  newProject: false,
  title: "A new plan",
  status: "",
  kind: "",
  repos: ["example-owner/example-repo"],
  supersedes: "",
  related: [],
  source: "",
  slug: "",
  body: "## Summary\n\nText.\n",
  message: "",
};

/**
 * Builds the error GitHub's reader or writer throws.
 * @param name - `GitHubError` or `WriteError`.
 * @param kind - What went wrong.
 * @returns The error.
 */
const error = (name: string, kind: string): Error => Object.assign(new Error("x"), { name, kind });

/**
 * Makes a made-up snapshot.
 * @param over - What differs from a normal one.
 * @param over.sha - The head.
 * @param over.files - The text of each file, by path.
 * @returns The snapshot.
 */
const snapshot = (over: { sha?: string; files?: Record<string, string> } = {}) => {
  const files: Record<string, string> = {
    [OLD]: PLAN_TEXT,
    "docs/alpha/notes.md": DOC_TEXT,
    "INDEX.md": INDEX_TEXT,
    ...over.files,
  };
  return {
    sha: over.sha ?? HEAD,
    entries: Object.keys(files).map((path) => ({ path, sha: path, size: 1 })),
    /**
     * Reads a file of the made-up snapshot.
     * @param entry - The file.
     * @param entry.path - Its path.
     * @returns Its text.
     */
    readText: async (entry: { path: string }) => files[entry.path] ?? "",
  };
};

beforeEach(() => {
  vi.setSystemTime(new Date("2026-04-01T12:00:00Z"));
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  mocks.openSnapshot.mockReset().mockResolvedValue(snapshot());
  mocks.commit.mockReset().mockResolvedValue({ sha: "b".repeat(40) });
  mocks.writeConfig
    .mockReset()
    .mockReturnValue({ author: { name: "A", email: "a@b.co" }, timeZone: "UTC" });
});

describe("a review", () => {
  it("shows the new file, all added, and the index, and makes no commit", async () => {
    const outcome = await performCreate(request, TOKEN);
    expect(outcome).toMatchObject({
      status: "review",
      defaultMessage: "Add alpha plan: A new plan",
      warnings: [],
    });
    const diffs = outcome.status === "review" ? outcome.diffs : [];
    expect(diffs.map((d) => d.path)).toEqual(["plans/alpha/2026-04-01-a-new-plan.md", "INDEX.md"]);
    expect(diffs[0]).toMatchObject({ removed: 0, tooLarge: false });
    expect(diffs[0]?.added).toBeGreaterThan(10);
    expect(diffs[1]).toMatchObject({ added: 1, removed: 0 });
    expect(mocks.commit).not.toHaveBeenCalled();
  });

  it("also shows the change to the entry it replaces", async () => {
    const outcome = await performCreate({ ...request, supersedes: OLD }, TOKEN);
    const diffs = outcome.status === "review" ? outcome.diffs : [];
    expect(diffs.map((d) => d.path)).toEqual([
      "plans/alpha/2026-04-01-a-new-plan.md",
      "INDEX.md",
      OLD,
    ]);
    expect(diffs[2]).toMatchObject({ added: 2, removed: 2 });
  });
});

describe("a save", () => {
  it("commits the file, the index and the replaced entry in one commit, on the head the page started from", async () => {
    await expect(
      performCreate({ ...request, intent: "save", supersedes: OLD }, TOKEN),
    ).resolves.toEqual({ status: "saved", path: "plans/alpha/2026-04-01-a-new-plan.md" });
    expect(mocks.commit).toHaveBeenCalledTimes(1);
    const [token, commit] = mocks.commit.mock.calls[0] as [
      string,
      { baseSha: string; message: string; files: { path: string; text: string }[] },
    ];
    expect(token).toBe(TOKEN);
    expect(commit.baseSha).toBe(HEAD);
    expect(commit.message).toBe("Add alpha plan: A new plan");
    expect(commit.files.map((f) => f.path)).toEqual([
      "plans/alpha/2026-04-01-a-new-plan.md",
      "INDEX.md",
      OLD,
    ]);
    expect(commit.files[0]?.text).toContain("title: A new plan\n");
    expect(commit.files[0]?.text).toContain(`supersedes: ${OLD}\n`);
    expect(commit.files[2]?.text).toContain("status: abandoned\n");
  });

  it("starts a new project when the user chose to", async () => {
    await performCreate({ ...request, intent: "save", project: "delta", newProject: true }, TOKEN);
    const files = mocks.commit.mock.calls[0]?.[1].files as { path: string; text: string }[];
    expect(files[0]?.path).toBe("plans/delta/2026-04-01-a-new-plan.md");
    expect(files[1]?.text).toContain("## delta\n");
  });

  it("uses the message it is given, trimmed", async () => {
    await performCreate({ ...request, intent: "save", message: "  Start the plan  " }, TOKEN);
    expect(mocks.commit.mock.calls[0]?.[1].message).toBe("Start the plan");
  });
});

describe("what stops a review or a save", () => {
  it.each(["review", "save"] as const)(
    "refuses on a %s when the repository has moved",
    async (intent) => {
      mocks.openSnapshot.mockResolvedValue(snapshot({ sha: "c".repeat(40) }));
      await expect(performCreate({ ...request, intent }, TOKEN)).resolves.toMatchObject({
        reason: "conflict",
      });
      expect(mocks.commit).not.toHaveBeenCalled();
    },
  );

  it("refuses a project that does not exist unless the user chose a new one", async () => {
    const outcome = await performCreate({ ...request, intent: "save", project: "delta" }, TOKEN);
    expect(outcome).toMatchObject({ reason: "invalid" });
    expect(outcome.status === "failed" && outcome.problems.join(" ")).toContain("new project");
    expect(mocks.commit).not.toHaveBeenCalled();
  });

  it.each([
    ["a project that is not kebab-case", { project: "../x", newProject: true }],
    ["a file that already exists", { type: "doc" as const, slug: "notes", title: "Notes" }],
    ["a status the type does not have", { status: "current" }],
    ["a replaced entry that is not there", { supersedes: "plans/alpha/none.md" }],
    ["a replaced entry of the other type", { supersedes: "docs/alpha/notes.md" }],
    ["a title that gives no slug", { title: "日本語" }],
  ])("refuses %s, and writes nothing", async (_name, over) => {
    const outcome = await performCreate({ ...request, intent: "save", ...over }, TOKEN);
    expect(outcome).toMatchObject({ status: "failed", reason: "invalid" });
    expect(mocks.commit).not.toHaveBeenCalled();
  });

  it("says the index is not there when the repository has none", async () => {
    const noIndex = snapshot();
    noIndex.entries = noIndex.entries.filter((e) => e.path !== "INDEX.md");
    mocks.openSnapshot.mockResolvedValue(noIndex);
    await expect(performCreate(request, TOKEN)).resolves.toMatchObject({ reason: "not-found" });
  });

  it("blocks a secret in the text, with its line and without its value", async () => {
    const secret = fakeSecret("ghp_", 36);
    const outcome = await performCreate(
      { ...request, intent: "save", body: `${request.body}${secret}\n` },
      TOKEN,
    );
    expect(outcome).toMatchObject({ reason: "secret" });
    expect(JSON.stringify(outcome)).not.toContain(secret);
    expect(mocks.commit).not.toHaveBeenCalled();
  });

  it("switches saving off when the author or the time zone is not set", async () => {
    mocks.writeConfig.mockImplementation(() => {
      throw new Error("PLANS_TIMEZONE is not set.");
    });
    await expect(performCreate(request, TOKEN)).resolves.toMatchObject({ reason: "not-set-up" });
    expect(mocks.openSnapshot).not.toHaveBeenCalled();
  });
});

describe("failures from GitHub", () => {
  it.each([
    ["GitHubError", "unauthorized", "unauthorized"],
    ["WriteError", "conflict", "conflict"],
    ["WriteError", "forbidden", "forbidden"],
    ["WriteError", "unavailable", "unavailable"],
    ["WriteError", "refused", "invalid"],
  ])(
    "turns a %s of kind %s into %s, with nothing else in the answer",
    async (name, kind, reason) => {
      mocks.commit.mockRejectedValue(error(name, kind));
      await expect(performCreate({ ...request, intent: "save" }, TOKEN)).resolves.toEqual({
        status: "failed",
        reason,
        problems: [],
        findings: [],
      });
    },
  );

  it("lets anything else through, such as the redirect to sign-in", async () => {
    mocks.openSnapshot.mockRejectedValue(new Error("NEXT_REDIRECT"));
    await expect(performCreate(request, TOKEN)).rejects.toThrow("NEXT_REDIRECT");
  });
});
