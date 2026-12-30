/**
 * @file Tests for what search engines are told they may request.
 */

import { afterEach, describe, expect, it, vi } from "vitest";

import { GET } from "./route";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("robots.txt", () => {
  it("disallows everything on a deployment without the public home page", async () => {
    vi.stubEnv("PUBLIC_SITE", "");

    expect(await GET().text()).toBe("User-agent: *\nDisallow: /\n");
  });

  it("allows the public home page and the build's files when the page is on", async () => {
    vi.stubEnv("PUBLIC_SITE", "on");

    expect(await GET().text()).toBe(
      "User-agent: *\nAllow: /$\nAllow: /_next/static/\nDisallow: /\n",
    );
  });
});
