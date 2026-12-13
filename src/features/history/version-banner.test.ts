/**
 * @file Tests for the note above an earlier version of a file.
 */

import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { html } from "@/test/render";

import { VersionBanner } from "./version-banner";

describe("VersionBanner", () => {
  const NEW = "c".repeat(40);
  const OLD = "a".repeat(40);
  const commits = [
    { sha: NEW, date: "2026-01-02T03:04:05Z", author: "Example Author", message: "Second" },
    { sha: OLD, date: "2026-01-01T03:04:05Z", author: "Example Author", message: "<b>First</b>" },
  ];

  it("says a version is earlier and leads back, and says when it is the current one", () => {
    const earlier = html(
      createElement(VersionBanner, {
        path: "plans/p/a.md",
        commit: commits[1]!,
        current: commits[0]!,
        currentHref: "/view/plans/p/a.md",
      }),
    );
    const current = html(
      createElement(VersionBanner, {
        path: "plans/p/a.md",
        commit: commits[0]!,
        current: commits[0]!,
        currentHref: "/view/plans/p/a.md",
      }),
    );

    expect(earlier).toContain("This is an earlier version.");
    expect(earlier).toContain('href="/view/plans/p/a.md"');
    expect(earlier).toContain(`href="/compare/plans/p/a.md?from=${OLD}&amp;to=${NEW}"`);
    expect(current).toContain("This is the current version.");
    expect(current).not.toContain("/compare/");
  });
});
