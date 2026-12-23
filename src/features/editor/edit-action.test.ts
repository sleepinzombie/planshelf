/**
 * @file Tests for the editor's server action: it checks the session first, refuses a form that is
 * not the editor's, answers with a state when a save does not go ahead, and redirects to the
 * document when one does.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  requireAccessToken: vi.fn(),
  performEdit: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("@/lib/auth/viewer", () => ({
  requireUser: mocks.requireUser,
  requireAccessToken: mocks.requireAccessToken,
}));
vi.mock("./perform-edit", () => ({ performEdit: mocks.performEdit }));
vi.mock("next/navigation", () => ({
  /**
   * Stands in for the redirect, which really throws.
   * @param to - Where to go.
   */
  redirect: (to: string) => {
    mocks.redirect(to);
    throw new Error("NEXT_REDIRECT");
  },
}));

import { editEntry } from "./edit-action";
import { IDLE } from "./edit-state";

/**
 * Makes the form a browser would post.
 * @param over - Fields to set.
 * @returns The form.
 */
const form = (over: Record<string, string> = {}): FormData => {
  const data = new FormData();
  for (const [name, value] of Object.entries({
    intent: "save",
    path: "plans/example-project/2026-01-01-example.md",
    base: "a".repeat(40),
    body: "text",
    "fm.title": "Example",
    ...over,
  })) {
    data.set(name, value);
  }
  return data;
};

beforeEach(() => {
  mocks.requireUser.mockReset().mockResolvedValue({ id: 1, login: "example-user", avatarUrl: "" });
  mocks.requireAccessToken.mockReset().mockResolvedValue("ghu_madeUpUserToken");
  mocks.performEdit.mockReset();
  mocks.redirect.mockReset();
});

describe("editEntry", () => {
  it("checks the session before it reads the form", async () => {
    mocks.requireUser.mockRejectedValue(new Error("NEXT_REDIRECT"));
    await expect(editEntry(IDLE, form())).rejects.toThrow("NEXT_REDIRECT");
    expect(mocks.performEdit).not.toHaveBeenCalled();
  });

  it("answers with a state and does no work for a form that is not the editor's", async () => {
    const state = await editEntry(IDLE, form({ path: "package.json" }));
    expect(state).toMatchObject({ status: "failed", reason: "invalid" });
    expect(mocks.performEdit).not.toHaveBeenCalled();
  });

  it("gives the checked request and the user's token to the work", async () => {
    mocks.performEdit.mockResolvedValue({ status: "idle" });
    await editEntry(IDLE, form({ intent: "review" }));
    expect(mocks.performEdit).toHaveBeenCalledWith(
      expect.objectContaining({ intent: "review", changes: { title: "Example" } }),
      "ghu_madeUpUserToken",
    );
  });

  it("answers with what the work found when a save does not go ahead", async () => {
    const failed = { status: "failed", reason: "conflict", problems: [], findings: [] };
    mocks.performEdit.mockResolvedValue(failed);
    await expect(editEntry(IDLE, form())).resolves.toEqual(failed);
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("redirects to the document when the save goes through", async () => {
    mocks.performEdit.mockResolvedValue({
      status: "saved",
      path: "plans/example-project/2026-01-01-example.md",
    });
    await expect(editEntry(IDLE, form())).rejects.toThrow("NEXT_REDIRECT");
    expect(mocks.redirect).toHaveBeenCalledWith(
      "/view/plans/example-project/2026-01-01-example.md",
    );
  });
});
