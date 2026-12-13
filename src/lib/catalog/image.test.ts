/**
 * @file Tests for loading an image. The repository is made up. The point of these tests is what
 * is never read: a path that is not an image of the repository must not cause a single file to be
 * fetched.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

import type { GitHubErrorKind } from "@/lib/github/reader/errors";

import { loadImage } from "./image";

const mocks = vi.hoisted(() => ({ openSnapshot: vi.fn() }));

vi.mock("@/lib/github/repository", () => ({ openSnapshot: mocks.openSnapshot }));

describe("loadImage", () => {
  const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
  let readBytes: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mocks.openSnapshot.mockReset();
    readBytes = vi.fn(async () => PNG);
    mocks.openSnapshot.mockResolvedValue({
      entries: [
        { path: "assets/a.png", sha: "1".repeat(40), size: 4 },
        { path: "assets/page.html", sha: "2".repeat(40), size: 4 },
        { path: "assets/vector.svg", sha: "3".repeat(40), size: 4 },
      ],
      readBytes,
    });
  });

  it("loads an image of the repository with the type of its extension", async () => {
    expect(await loadImage("assets/a.png")).toEqual({
      status: "ok",
      bytes: PNG,
      type: "image/png",
    });
    expect(await loadImage("assets/vector.svg")).toMatchObject({ type: "image/svg+xml" });
    expect(readBytes).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["a file that is not in the repository", "assets/missing.png"],
    ["a path with a different case", "Assets/a.png"],
    ["a path that tries to leave the folder", "assets/../assets/a.png"],
    ["a path that is empty", ""],
  ])("says not found for %s, without reading any file", async (_, path) => {
    expect(await loadImage(path)).toEqual({ status: "not-found" });
    expect(readBytes).not.toHaveBeenCalled();
  });

  it("says not found, before even opening the repository, for a file that is not an image", async () => {
    expect(await loadImage("assets/page.html")).toEqual({ status: "not-found" });
    expect(mocks.openSnapshot).not.toHaveBeenCalled();
  });

  it.each<GitHubErrorKind>([
    "unauthorized",
    "forbidden",
    "not-found",
    "rate-limited",
    "unavailable",
    "invalid",
  ])("turns a %s failure into a result", async (kind) => {
    mocks.openSnapshot.mockRejectedValue(
      Object.assign(new Error("fixed"), { name: "GitHubError", kind }),
    );

    expect(await loadImage("assets/a.png")).toEqual({ status: "error", kind });
  });

  it("also catches a failure while reading the bytes", async () => {
    readBytes.mockRejectedValue(
      Object.assign(new Error("fixed"), { name: "GitHubError", kind: "invalid" }),
    );

    expect(await loadImage("assets/a.png")).toEqual({ status: "error", kind: "invalid" });
  });

  it("throws anything else on, so a redirect to sign-in keeps its meaning", async () => {
    const redirect = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;replace;/auth/login",
    });
    mocks.openSnapshot.mockRejectedValue(redirect);

    await expect(loadImage("assets/a.png")).rejects.toBe(redirect);
  });
});
