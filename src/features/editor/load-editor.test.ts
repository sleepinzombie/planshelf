/**
 * @file Tests for loading an entry for the editor. What matters is what is never read: a path the
 * repository does not list must not cause a file to be fetched.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

import { entry } from "@/test/entries";
import { PLAN_TEXT } from "@/test/authoring";

const mocks = vi.hoisted(() => ({ loadRepository: vi.fn(), writeConfig: vi.fn() }));

vi.mock("@/lib/catalog/load", () => ({ loadRepository: mocks.loadRepository }));
vi.mock("@/lib/github/write/config", () => ({ getWriteConfig: mocks.writeConfig }));

import { loadEditor } from "./load-editor";

const PATH = "plans/alpha/2026-03-01-third.md";
const SHA = "c".repeat(40);
let readText: ReturnType<typeof vi.fn>;

/**
 * Sets up the repository the loader reads from.
 * @param files - Files in the tree besides the entry.
 */
const repository = (files: string[] = []): void => {
  mocks.loadRepository.mockResolvedValue({
    status: "ok",
    catalog: { entries: [entry(PATH, "title: Third plan", "status: active")] },
    snapshot: {
      sha: SHA,
      entries: [PATH, ...files].map((path) => ({ path, sha: SHA, size: 1 })),
      readText,
    },
  });
};

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  readText = vi.fn().mockResolvedValue(PLAN_TEXT);
  mocks.loadRepository.mockReset();
  mocks.writeConfig.mockReset().mockReturnValue({});
});

describe("loadEditor", () => {
  it("gives the front matter as written, the body, the commit and whether saving is set up", async () => {
    repository();
    const result = await loadEditor(PATH);
    expect(result).toMatchObject({ status: "ok", sha: SHA, canSave: true });
    expect(result.status === "ok" && result.fields).toMatchObject({
      title: "Third plan",
      status: "active",
      reviewer: "someone",
    });
    expect(result.status === "ok" && result.body.startsWith("\n# Third plan")).toBe(true);
  });

  it("normalises line endings, so a file saved with CRLF is edited as one", async () => {
    repository();
    readText.mockResolvedValue(PLAN_TEXT.replaceAll("\n", "\r\n"));
    const result = await loadEditor(PATH);
    expect(result.status === "ok" && result.body.includes("\r")).toBe(false);
  });

  it("says saving is off, without failing, when the settings are not in place", async () => {
    repository();
    mocks.writeConfig.mockImplementation(() => {
      throw new Error("PLANS_TIMEZONE is not set.");
    });
    await expect(loadEditor(PATH)).resolves.toMatchObject({ status: "ok", canSave: false });
  });

  it("is not found, and reads nothing, for a path the repository does not list", async () => {
    repository();
    await expect(loadEditor("plans/alpha/none.md")).resolves.toEqual({ status: "not-found" });
    expect(readText).not.toHaveBeenCalled();
  });

  it("is not found for a file that is not an entry", async () => {
    repository(["README.md"]);
    await expect(loadEditor("README.md")).resolves.toEqual({ status: "not-found" });
    expect(readText).not.toHaveBeenCalled();
  });

  it("says when the file has no front matter to edit", async () => {
    repository();
    readText.mockResolvedValue("# Only a body\n");
    await expect(loadEditor(PATH)).resolves.toMatchObject({ status: "no-front-matter" });
  });

  it("passes on the kind of failure GitHub reported, and throws anything else", async () => {
    mocks.loadRepository.mockResolvedValue({ status: "error", kind: "rate-limited" });
    await expect(loadEditor(PATH)).resolves.toEqual({ status: "error", kind: "rate-limited" });
    repository();
    readText.mockRejectedValue(
      Object.assign(new Error("x"), { name: "GitHubError", kind: "unavailable" }),
    );
    await expect(loadEditor(PATH)).resolves.toEqual({ status: "error", kind: "unavailable" });
    readText.mockRejectedValue(new Error("boom"));
    await expect(loadEditor(PATH)).rejects.toThrow("boom");
  });
});
