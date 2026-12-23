/**
 * @file Tests for the New page's server action: it checks the session first, refuses a form that is
 * not the page's, answers with a state when a save does not go ahead, and redirects to the new
 * document when one does.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  requireAccessToken: vi.fn(),
  performCreate: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("@/lib/auth/viewer", () => ({
  requireUser: mocks.requireUser,
  requireAccessToken: mocks.requireAccessToken,
}));
vi.mock("./perform-create", () => ({ performCreate: mocks.performCreate }));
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

import { createEntry } from "./create-action";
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
    type: "plan",
    base: "a".repeat(40),
    project: "alpha",
    title: "A new plan",
    body: "text",
    ...over,
  })) {
    data.set(name, value);
  }
  return data;
};

beforeEach(() => {
  mocks.requireUser.mockReset().mockResolvedValue({ id: 1, login: "example-user", avatarUrl: "" });
  mocks.requireAccessToken.mockReset().mockResolvedValue("ghu_madeUpUserToken");
  mocks.performCreate.mockReset();
  mocks.redirect.mockReset();
});

describe("createEntry", () => {
  it("checks the session before it reads the form", async () => {
    mocks.requireUser.mockRejectedValue(new Error("NEXT_REDIRECT"));
    await expect(createEntry(IDLE, form())).rejects.toThrow("NEXT_REDIRECT");
    expect(mocks.performCreate).not.toHaveBeenCalled();
  });

  it("answers with a state and does no work for a form that is not the page's", async () => {
    const state = await createEntry(IDLE, form({ type: "note" }));
    expect(state).toMatchObject({ status: "failed", reason: "invalid" });
    expect(mocks.performCreate).not.toHaveBeenCalled();
  });

  it("gives the checked request and the user's token to the work", async () => {
    mocks.performCreate.mockResolvedValue({ status: "idle" });
    await createEntry(IDLE, form({ intent: "review" }));
    expect(mocks.performCreate).toHaveBeenCalledWith(
      expect.objectContaining({ intent: "review", title: "A new plan", project: "alpha" }),
      "ghu_madeUpUserToken",
    );
  });

  it("answers with what the work found when a save does not go ahead", async () => {
    const failed = { status: "failed", reason: "conflict", problems: [], findings: [] };
    mocks.performCreate.mockResolvedValue(failed);
    await expect(createEntry(IDLE, form())).resolves.toEqual(failed);
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("redirects to the new document when the save goes through", async () => {
    mocks.performCreate.mockResolvedValue({
      status: "saved",
      path: "plans/alpha/2026-04-01-a-new-plan.md",
    });
    await expect(createEntry(IDLE, form())).rejects.toThrow("NEXT_REDIRECT");
    expect(mocks.redirect).toHaveBeenCalledWith("/view/plans/alpha/2026-04-01-a-new-plan.md");
  });
});
