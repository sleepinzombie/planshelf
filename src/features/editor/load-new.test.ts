/**
 * @file Tests for loading the New page: what it holds, and that saving is reported off when the
 * settings are not in place.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

import { entry } from "@/test/entries";

const mocks = vi.hoisted(() => ({ loadRepository: vi.fn(), writeConfig: vi.fn() }));

vi.mock("@/lib/catalog/load", () => ({ loadRepository: mocks.loadRepository }));
vi.mock("@/lib/github/write/config", () => ({ getWriteConfig: mocks.writeConfig }));

import { loadNewPage } from "./load-new";

const SHA = "c".repeat(40);

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.setSystemTime(new Date("2026-04-01T12:00:00Z"));
  mocks.writeConfig.mockReset().mockReturnValue({ timeZone: "UTC" });
  mocks.loadRepository.mockReset().mockResolvedValue({
    status: "ok",
    catalog: {
      entries: [
        entry("plans/beta/2026-01-01-b.md", "title: B", "status: active"),
        entry("docs/alpha/a.md", "title: A", "status: current", "kind: reference"),
        entry("plans/alpha/2026-01-02-c.md", "title: C", "status: done"),
      ],
    },
    snapshot: {
      sha: SHA,
      entries: [
        "plans/beta/2026-01-01-b.md",
        "docs/alpha/a.md",
        "plans/alpha/2026-01-02-c.md",
        "README.md",
      ].map((path) => ({ path, sha: SHA, size: 1 })),
    },
  });
});

describe("loadNewPage", () => {
  it("gives the commit, the projects sorted, what could be replaced and today's date", async () => {
    await expect(loadNewPage()).resolves.toEqual({
      status: "ok",
      sha: SHA,
      projects: ["alpha", "beta"],
      choices: [
        { path: "plans/beta/2026-01-01-b.md", title: "B", type: "plan", status: "active" },
        { path: "docs/alpha/a.md", title: "A", type: "doc", status: "current" },
        { path: "plans/alpha/2026-01-02-c.md", title: "C", type: "plan", status: "done" },
      ],
      today: "2026-04-01",
      canSave: true,
    });
  });

  it("sends no file content, only what the catalog already holds", async () => {
    expect(JSON.stringify(await loadNewPage())).not.toContain("README");
  });

  it("reports saving off, without failing, when the settings are not in place", async () => {
    mocks.writeConfig.mockImplementation(() => {
      throw new Error("PLANS_TIMEZONE is not set.");
    });
    await expect(loadNewPage()).resolves.toMatchObject({ status: "ok", today: "", canSave: false });
  });

  it("passes on the kind of failure GitHub reported", async () => {
    mocks.loadRepository.mockResolvedValue({ status: "error", kind: "rate-limited" });
    await expect(loadNewPage()).resolves.toEqual({ status: "error", kind: "rate-limited" });
  });
});
