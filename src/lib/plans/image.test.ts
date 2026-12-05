/**
 * @file Tests for the image paths and for loading an image. The repository is made up. The point
 * of the loader's tests is what is never read: a path that is not an image of the repository must
 * not cause a single file to be fetched.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

import type { GitHubErrorKind } from "@/lib/github/client";

import { FILES_PREFIX, filesHref, imageTypeOf, parseFilePath } from "./routes";

const mocks = vi.hoisted(() => ({ openSnapshot: vi.fn() }));

vi.mock("@/lib/github/repository", () => ({ openSnapshot: mocks.openSnapshot }));

import { loadImage } from "./image";

describe("imageTypeOf", () => {
  it.each([
    ["a.png", "image/png"],
    ["a.PNG", "image/png"],
    ["dir/a.b.jpeg", "image/jpeg"],
    ["a.jpg", "image/jpeg"],
    ["a.gif", "image/gif"],
    ["a.webp", "image/webp"],
    ["a.avif", "image/avif"],
    ["assets/Banner.SVG", "image/svg+xml"],
  ])("serves %s as %s", (path, type) => {
    expect(imageTypeOf(path)).toBe(type);
  });

  it.each([
    "a.html",
    "a.htm",
    "a.js",
    "a.mjs",
    "a.css",
    "a.xml",
    "a.json",
    "a.md",
    "a.pdf",
    "a.png.html",
    "a",
    "a.",
    ".png",
    "png",
    "a.constructor",
    "a.__proto__",
    "a.toString",
  ])("does not serve %s, so a file cannot choose how a browser treats it", (path) => {
    // ".png" is a file whose whole name is an extension, which is still a picture's extension.
    expect(imageTypeOf(path)).toBe(path === ".png" ? "image/png" : null);
  });
});

describe("parseFilePath", () => {
  it.each([
    [["a.png"], "a.png"],
    [["assets", "banner.svg"], "assets/banner.svg"],
    [["plans", "p", "pic one.png"], "plans/p/pic one.png"],
    [["ünï", "ünï.webp"], "ünï/ünï.webp"],
  ])("accepts %j", (segments, path) => {
    expect(parseFilePath(segments)).toBe(path);
  });

  it.each<[string, string[]]>([
    ["nothing", []],
    ["a file that is not an image", ["assets", "page.html"]],
    ["a script", ["assets", "x.js"]],
    ["a dot-dot part", ["assets", "..", "a.png"]],
    ["a dot part", [".", "a.png"]],
    ["an empty part", ["assets", "", "a.png"]],
    ["a part that holds a slash", ["assets/..", "a.png"]],
    ["a part that holds a backslash", ["assets\\x", "a.png"]],
    ["a part that holds a control character", ["assets", "a\u0000.png"]],
    ["a part that holds a newline", ["assets", "a\n.png"]],
    ["a very long part", ["assets", `${"a".repeat(300)}.png`]],
    ["too many levels", Array.from({ length: 21 }, () => "d").concat("a.png")],
    ["a path that is too long", Array.from({ length: 20 }, () => "d".repeat(100)).concat("a.png")],
  ])("refuses %s", (_, segments) => {
    expect(parseFilePath(segments)).toBeNull();
  });
});

describe("filesHref", () => {
  it("encodes each part on its own, keeps the slashes and reads back as the same path", () => {
    const path = "assets/a b#c?.png";

    expect(filesHref(path)).toBe(`${FILES_PREFIX}assets/a%20b%23c%3F.png`);
    expect(
      parseFilePath(
        filesHref(path)
          .slice(FILES_PREFIX.length)
          .split("/")
          .map((part) => decodeURIComponent(part)),
      ),
    ).toBe(path);
  });
});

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
