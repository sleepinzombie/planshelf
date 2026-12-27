/**
 * @file Tests for the route an open page asks about the head commit: what it answers, that nothing
 * stores it, and what it does when GitHub cannot be asked.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ readHeadSha: vi.fn() }));

vi.mock("@/lib/github/repository", () => mocks);

import { GET } from "./route";

beforeEach(() => {
  mocks.readHeadSha.mockReset();
});

describe("GET /api/head", () => {
  it("answers with the head commit and never stores it", async () => {
    mocks.readHeadSha.mockResolvedValue("a".repeat(40));
    const response = await GET();

    expect(await response.json()).toEqual({ sha: "a".repeat(40) });
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  it("tells whose problem a failure is, and says nothing about the repository", async () => {
    mocks.readHeadSha.mockRejectedValue(
      Object.assign(new Error("details"), { name: "GitHubError", kind: "rate-limited" }),
    );
    const response = await GET();

    expect(response.status).toBe(429);
    expect(await response.text()).not.toContain("details");
  });
});
