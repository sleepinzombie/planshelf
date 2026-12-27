/**
 * @file Tests for reading the changelog, including that the repository's own file is one the
 * Changelog page shows in full.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { parseChangelog } from "./changelog";

describe("parseChangelog", () => {
  it("reads releases and their groups, and leaves out a release with no change", () => {
    const text = [
      "# Changelog",
      "An introduction.",
      "## Unreleased",
      "## 1.1.0 - 2026-02-02",
      "### Added",
      "- Search.",
      "### Fixed",
      "- A typo.",
    ].join("\n");

    expect(parseChangelog(text)).toEqual([
      {
        version: "1.1.0",
        date: "2026-02-02",
        groups: [
          { title: "Added", body: "- Search.\n" },
          { title: "Fixed", body: "- A typo.\n" },
        ],
      },
    ]);
  });

  it("shows unreleased changes as a release with no version", () => {
    expect(parseChangelog("## Unreleased\n### Added\n- Search.")[0]).toMatchObject({
      version: null,
      date: null,
    });
  });

  it("shows every entry of the repository's own changelog, in known groups", () => {
    const file = readFileSync(join(process.cwd(), "CHANGELOG.md"), "utf8");
    const groups = parseChangelog(file).flatMap((release) => release.groups);
    // An entry under a heading the parser does not know would be written but not shown.
    const written = file.match(/^- /gm)?.length;
    const shown = groups.flatMap((group) => group.body.match(/^- /gm) ?? []).length;

    expect(shown).toBe(written);
    for (const { title } of groups) {
      expect(["Added", "Improved", "Fixed"]).toContain(title);
    }
  });
});
