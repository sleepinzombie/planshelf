/**
 * @file Tests for dating the unreleased entries of the changelog and checking that a version has
 * its section.
 */

import { describe, expect, it } from "vitest";

import { checkChangelog, releaseChangelog } from "./changelog.mjs";

const RELEASED = "## 1.0.0 - 2026-01-01\n\n### Added\n\n- Sign in.\n";
const UNRELEASED = `# Changelog\n\n## Unreleased\n\n### Added\n\n- Search.\n\n${RELEASED}`;

describe("releaseChangelog", () => {
  it("dates the unreleased entries and leaves an empty heading for the next ones", () => {
    const out = releaseChangelog(UNRELEASED, "1.1.0", "2026-02-02");

    expect(out).toContain("## Unreleased\n\n## 1.1.0 - 2026-02-02\n\n### Added\n\n- Search.");
    expect(checkChangelog(out, "1.1.0")).toBeNull();
  });

  it("changes nothing when it is run again for the same version", () => {
    const once = releaseChangelog(UNRELEASED, "1.1.0", "2026-02-02");

    expect(releaseChangelog(once, "1.1.0", "2026-02-03")).toBe(once);
  });

  it("refuses a release with nothing to say", () => {
    expect(() => releaseChangelog(`## Unreleased\n\n${RELEASED}`, "1.0.1", "2026-02-02")).toThrow(
      /nothing under Unreleased/,
    );
  });

  it("does not make a second section for a version that has one", () => {
    expect(() => releaseChangelog(UNRELEASED, "1.0.0", "2026-02-02")).toThrow(/already has/);
  });
});

describe("checkChangelog", () => {
  it("refuses a version with no section, or with an empty one", () => {
    expect(checkChangelog(RELEASED, "1.0.1")).toMatch(/no entries for 1\.0\.1/);
    expect(checkChangelog("## 1.0.1 - 2026-01-02\n", "1.0.1")).toMatch(/no entries/);
  });

  it("refuses entries that are still unreleased", () => {
    expect(checkChangelog(UNRELEASED, "1.0.0")).toMatch(/still has entries under Unreleased/);
  });
});
