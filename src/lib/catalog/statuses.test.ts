/**
 * @file Tests for whether an entry's status is one its type can have.
 */

import { describe, expect, it } from "vitest";

import { entry } from "@/test/entries";

import { hasKnownStatus, unknownStatusMessage } from "./statuses";

describe("hasKnownStatus", () => {
  it("is true only for a status the entry's own type can have", () => {
    expect(hasKnownStatus(entry("plans/p/a.md", "status: active"))).toBe(true);
    expect(hasKnownStatus(entry("docs/p/a.md", "status: current"))).toBe(true);
    expect(hasKnownStatus(entry("plans/p/a.md", "status: current"))).toBe(false);
    expect(hasKnownStatus(entry("docs/p/a.md", "status: active"))).toBe(false);
    expect(hasKnownStatus(entry("docs/p/a.md", "title: No status"))).toBe(false);
  });
});

describe("unknownStatusMessage", () => {
  it("names the file and its status, or says it has none", () => {
    expect(unknownStatusMessage(entry("plans/p/a.md", "title: A", "status: current"))).toBe(
      "plans/p/a.md has the status 'current', which is not a status a plan can have",
    );
    expect(unknownStatusMessage(entry("docs/p/b.md", "title: B"))).toBe(
      "docs/p/b.md has no status, which is not a status a doc can have",
    );
  });
});
