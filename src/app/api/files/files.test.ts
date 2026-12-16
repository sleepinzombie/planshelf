/**
 * @file Tests for the route that serves the repository's images: what it sends, with which headers,
 * and what it refuses. The images are made up. An SVG with a script in it is served too, and the
 * test checks the headers that stop it from running when it is opened on its own.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ImageResult } from "@/lib/catalog/image";

const mocks = vi.hoisted(() => ({ loadImage: vi.fn() }));

vi.mock("@/lib/catalog/image", () => ({ loadImage: mocks.loadImage }));

import { GET } from "./[...path]/route";

/**
 * Asks the route for an image.
 * @param segments - The parts of the path after `/api/files/`.
 * @returns The response.
 */
const get = (...segments: string[]) =>
  GET(new Request("https://planshelf.example/api/files/x"), {
    params: Promise.resolve({ path: segments }),
  } as Parameters<typeof GET>[1]);

const SVG_WITH_SCRIPT = new TextEncoder().encode(
  '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>alert(2)</script></svg>',
);

beforeEach(() => {
  mocks.loadImage.mockReset();
});

describe("GET /api/files/<path>", () => {
  it("sends the image's bytes, with the type of its extension and a length", async () => {
    const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0xff, 0x00]);
    mocks.loadImage.mockResolvedValue({
      status: "ok",
      bytes,
      type: "image/png",
    } satisfies ImageResult);
    const response = await get("assets", "a.png");

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/png");
    expect(response.headers.get("content-length")).toBe("6");
    expect([...new Uint8Array(await response.arrayBuffer())]).toEqual([...bytes]);
    expect(mocks.loadImage).toHaveBeenCalledWith("assets/a.png");
  });

  it("is never stored, never sniffed, and carries a policy that keeps anything inside it from running", async () => {
    mocks.loadImage.mockResolvedValue({
      status: "ok",
      bytes: SVG_WITH_SCRIPT,
      type: "image/svg+xml",
    });
    const response = await get("assets", "evil.svg");
    const policy = response.headers.get("content-security-policy") ?? "";

    expect(response.headers.get("content-type")).toBe("image/svg+xml");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(policy).toContain("default-src 'none'");
    expect(policy).toMatch(/(^|; )sandbox($|;)/);
    expect(policy).not.toContain("allow-scripts");
    expect(policy).not.toMatch(/script-src|unsafe-eval/);
    expect(policy).toContain("frame-ancestors 'none'");
  });

  it.each<[string, string[]]>([
    ["a path that is not an image", ["assets", "page.html"]],
    ["a dot-dot part", ["assets", "..", "a.png"]],
    ["a part that holds a slash", ["assets/..", "a.png"]],
    ["nothing", []],
  ])("answers 404 for %s, without asking for any file", async (_, segments) => {
    const response = await get(...segments);

    expect(response.status).toBe(404);
    expect(mocks.loadImage).not.toHaveBeenCalled();
    expect(response.headers.get("content-type")).toContain("text/plain");
    expect(response.headers.get("content-security-policy")).toContain("sandbox");
  });

  it("answers 404 for an image the repository does not have, and says nothing about why", async () => {
    mocks.loadImage.mockResolvedValue({ status: "not-found" });
    const response = await get("assets", "missing.png");

    expect(response.status).toBe(404);
    expect(await response.text()).toBe("Not found.");
  });

  it.each<[string, number]>([
    ["unauthorized", 401],
    ["forbidden", 403],
    ["not-found", 404],
    ["rate-limited", 429],
    ["unavailable", 502],
    ["invalid", 502],
  ])("answers a %s failure with %i and a fixed message", async (kind, status) => {
    mocks.loadImage.mockResolvedValue({ status: "error", kind });
    const response = await get("assets", "a.png");

    expect(response.status).toBe(status);
    expect(await response.text()).toBe("The image could not be read.");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });
});
