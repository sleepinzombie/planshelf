/**
 * @file Tests for loading the repository for a page: a failure of GitHub becomes a result a page
 * can show, and anything else, such as the redirect to sign-in, is thrown on untouched.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

import type { GitHubErrorKind } from "@/lib/github/reader/errors";

const mocks = vi.hoisted(() => ({
  openSnapshot: vi.fn(),
  loadCatalog: vi.fn(),
}));

vi.mock("@/lib/github/repository", () => ({ openSnapshot: mocks.openSnapshot }));
vi.mock("./catalog", () => ({ loadCatalog: mocks.loadCatalog }));

import { loadRepository } from "./load";

/**
 * An error the way the repository reader raises one.
 * @param kind - What went wrong.
 * @returns The error.
 */
const githubError = (kind: GitHubErrorKind) =>
  Object.assign(new Error("fixed message"), { name: "GitHubError", kind });

beforeEach(() => {
  mocks.openSnapshot.mockReset();
  mocks.loadCatalog.mockReset();
});

describe("loadRepository", () => {
  it("returns the catalog of the snapshot it opened", async () => {
    const snapshot = { sha: "abc" };
    const catalog = { sha: "abc", entries: [], drift: [], hasIndex: true };
    mocks.openSnapshot.mockResolvedValue(snapshot);
    mocks.loadCatalog.mockResolvedValue(catalog);

    expect(await loadRepository()).toEqual({ status: "ok", catalog, snapshot });
    expect(mocks.loadCatalog).toHaveBeenCalledWith(snapshot);
  });

  it.each<GitHubErrorKind>([
    "unauthorized",
    "forbidden",
    "not-found",
    "rate-limited",
    "unavailable",
    "invalid",
  ])("turns a %s failure into a result", async (kind) => {
    mocks.openSnapshot.mockRejectedValue(githubError(kind));

    expect(await loadRepository()).toEqual({ status: "error", kind });
  });

  it("also catches a failure while reading the files, not only while opening the snapshot", async () => {
    mocks.openSnapshot.mockResolvedValue({});
    mocks.loadCatalog.mockRejectedValue(githubError("invalid"));

    expect(await loadRepository()).toEqual({ status: "error", kind: "invalid" });
  });

  it("throws anything else on, so a redirect to sign-in or a missing setting keeps its meaning", async () => {
    const redirect = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;replace;/auth/login",
    });
    mocks.openSnapshot.mockRejectedValue(redirect);
    await expect(loadRepository()).rejects.toBe(redirect);

    const missing = new Error("PLANS_REPO_OWNER is not set.");
    mocks.openSnapshot.mockRejectedValue(missing);
    await expect(loadRepository()).rejects.toBe(missing);
  });
});
