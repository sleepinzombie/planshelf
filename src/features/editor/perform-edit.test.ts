/**
 * @file Tests for doing what the editor's form asks for, against a made-up repository and a made-up
 * writer: the review, the save, the checks before either, and what each kind of failure becomes.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

import { DOC_TEXT, INDEX_TEXT, PLAN_TEXT, fakeSecret } from "@/test/authoring";

import type { EditRequest } from "./edit-input";
import { performEdit } from "./perform-edit";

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
const PATH = "plans/alpha/2026-03-01-third.md";
const BODY = PLAN_TEXT.slice(PLAN_TEXT.indexOf("\n# Third"));
const TOKEN = "ghu_madeUpUserToken";

const request: EditRequest = {
  intent: "review",
  path: PATH,
  base: HEAD,
  body: `${BODY}One more line.\n`,
  message: "",
  changes: {},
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
    [PATH]: PLAN_TEXT,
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
  it("shows what changes in the entry and in the index, and makes no commit", async () => {
    const outcome = await performEdit(request, TOKEN);
    expect(outcome).toMatchObject({
      status: "review",
      defaultMessage: "Update Third plan",
      warnings: [],
    });
    const diffs = outcome.status === "review" ? outcome.diffs : [];
    expect(diffs.map((d) => d.path)).toEqual([PATH, "INDEX.md"]);
    expect(diffs[0]).toMatchObject({ added: 2, removed: 1, tooLarge: false });
    expect(diffs[1]).toMatchObject({ added: 1, removed: 1 });
    expect(mocks.commit).not.toHaveBeenCalled();
  });

  it("carries the scan's warnings, with their lines", async () => {
    const outcome = await performEdit({ ...request, body: `${BODY}Ask jane@corp.test.\n` }, TOKEN);
    expect(outcome.status === "review" && outcome.warnings).toEqual([
      "line 18: email address j***@corp.test",
    ]);
  });
});

describe("a save", () => {
  it("commits the entry and the index in one commit on the head the editor started from", async () => {
    await expect(performEdit({ ...request, intent: "save" }, TOKEN)).resolves.toEqual({
      status: "saved",
      path: PATH,
    });
    expect(mocks.commit).toHaveBeenCalledTimes(1);
    const [token, commit] = mocks.commit.mock.calls[0] as [
      string,
      { baseSha: string; message: string; files: { path: string; text: string }[] },
    ];
    expect(token).toBe(TOKEN);
    expect(commit.baseSha).toBe(HEAD);
    expect(commit.message).toBe("Update Third plan");
    expect(commit.files.map((f) => f.path)).toEqual([PATH, "INDEX.md"]);
    expect(commit.files[0]?.text).toContain("updated: 2026-04-01\n");
  });

  it("uses the message it is given, trimmed", async () => {
    await performEdit({ ...request, intent: "save", message: "  Reword the summary  " }, TOKEN);
    expect(mocks.commit.mock.calls[0]?.[1].message).toBe("Reword the summary");
  });

  it("works the files out from the repository, so nothing in the post can name another file", async () => {
    await performEdit({ ...request, intent: "save", changes: { status: "done" } }, TOKEN);
    const files = mocks.commit.mock.calls[0]?.[1].files as { path: string; text: string }[];
    expect(files.map((f) => f.path)).toEqual([PATH, "INDEX.md"]);
    expect(files[0]?.text).toContain("status: done\n");
  });
});

describe("what stops a review or a save", () => {
  it.each(["review", "save"] as const)(
    "refuses on a %s when the repository has moved",
    async (intent) => {
      mocks.openSnapshot.mockResolvedValue(snapshot({ sha: "c".repeat(40) }));
      await expect(performEdit({ ...request, intent }, TOKEN)).resolves.toMatchObject({
        status: "failed",
        reason: "conflict",
      });
      expect(mocks.commit).not.toHaveBeenCalled();
    },
  );

  it("says the file is not there when the repository does not list it or the index", async () => {
    await expect(
      performEdit({ ...request, path: "plans/alpha/none.md" }, TOKEN),
    ).resolves.toMatchObject({
      reason: "not-found",
    });
    const noIndex = snapshot();
    noIndex.entries = noIndex.entries.filter((e) => e.path !== "INDEX.md");
    mocks.openSnapshot.mockResolvedValue(noIndex);
    await expect(performEdit(request, TOKEN)).resolves.toMatchObject({ reason: "not-found" });
  });

  it("says there is nothing to save, and names invalid values", async () => {
    await expect(performEdit({ ...request, body: BODY }, TOKEN)).resolves.toMatchObject({
      reason: "nothing-to-save",
    });
    await expect(
      performEdit({ ...request, changes: { status: "current" } }, TOKEN),
    ).resolves.toMatchObject({
      reason: "invalid",
      problems: ["status must be one of active, draft, done, abandoned"],
    });
  });

  it("blocks a secret, with its line and without its value", async () => {
    const secret = fakeSecret("ghp_", 36);
    const outcome = await performEdit(
      { ...request, intent: "save", body: `${BODY}${secret}\n` },
      TOKEN,
    );
    expect(outcome).toMatchObject({
      reason: "secret",
      findings: ["line 18: GitHub token: ghp_...(40 chars)"],
    });
    expect(JSON.stringify(outcome)).not.toContain(secret);
    expect(mocks.commit).not.toHaveBeenCalled();
  });

  it("switches saving off when the author or the time zone is not set", async () => {
    mocks.writeConfig.mockImplementation(() => {
      throw new Error("PLANS_TIMEZONE is not set.");
    });
    await expect(performEdit(request, TOKEN)).resolves.toMatchObject({ reason: "not-set-up" });
    expect(mocks.openSnapshot).not.toHaveBeenCalled();
  });
});

describe("failures from GitHub", () => {
  it.each([
    ["GitHubError", "unauthorized", "unauthorized"],
    ["GitHubError", "forbidden", "forbidden"],
    ["GitHubError", "rate-limited", "rate-limited"],
    ["GitHubError", "invalid", "unavailable"],
    ["WriteError", "conflict", "conflict"],
    ["WriteError", "forbidden", "forbidden"],
    ["WriteError", "unavailable", "unavailable"],
    ["WriteError", "refused", "invalid"],
  ])(
    "turns a %s of kind %s into %s, with nothing else in the answer",
    async (name, kind, reason) => {
      mocks.commit.mockRejectedValue(error(name, kind));
      const outcome = await performEdit({ ...request, intent: "save" }, TOKEN);
      expect(outcome).toEqual({ status: "failed", reason, problems: [], findings: [] });
    },
  );

  it("turns a failure to read the repository into a reason too", async () => {
    mocks.openSnapshot.mockRejectedValue(error("GitHubError", "unavailable"));
    await expect(performEdit(request, TOKEN)).resolves.toMatchObject({ reason: "unavailable" });
  });

  it("lets anything else through, such as the redirect to sign-in", async () => {
    mocks.openSnapshot.mockRejectedValue(new Error("NEXT_REDIRECT"));
    await expect(performEdit(request, TOKEN)).rejects.toThrow("NEXT_REDIRECT");
  });
});

describe("what is logged", () => {
  it("never holds the text, the path or the token, whatever fails", async () => {
    const log = vi.spyOn(console, "error");
    const hostile = {
      ...request,
      intent: "save" as const,
      body: `${BODY}<script>SECRET-BODY</script>\n`,
    };
    for (const kind of ["unauthorized", "forbidden", "conflict", "unavailable", "rate-limited"]) {
      mocks.commit.mockRejectedValueOnce(error("WriteError", kind));
      await performEdit(hostile, TOKEN);
    }
    mocks.openSnapshot.mockRejectedValueOnce(error("GitHubError", "unavailable"));
    await performEdit(hostile, TOKEN);
    const logged = JSON.stringify(log.mock.calls);
    for (const secret of ["SECRET-BODY", TOKEN, PATH]) expect(logged).not.toContain(secret);
  });
});
