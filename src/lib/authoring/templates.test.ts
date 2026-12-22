/**
 * @file Tests for the text a new entry starts from and the default commit subject.
 */

import { describe, expect, it } from "vitest";

import { scanText } from "./scan";
import { createSubject } from "./commit-subject";
import { templateFor } from "./templates";

describe("templateFor", () => {
  it("gives a plan its sections, a doc a short body and a decision its own", () => {
    expect(templateFor("plan", "")).toContain("## Decisions");
    expect(templateFor("doc", "reference")).toContain("## Details");
    expect(templateFor("doc", "write-up")).toBe(templateFor("doc", "reference"));
    expect(templateFor("doc", "decision")).toContain("## Options");
  });

  it("leaves out the title heading, which is added from the title", () => {
    for (const [type, kind] of [
      ["plan", ""],
      ["doc", "reference"],
      ["doc", "decision"],
    ] as const) {
      expect(templateFor(type, kind)).not.toMatch(/^# /m);
    }
  });

  it("ends in a newline, holds nothing the scan would block or warn about", () => {
    for (const [type, kind] of [
      ["plan", ""],
      ["doc", "reference"],
      ["doc", "decision"],
    ] as const) {
      const text = templateFor(type, kind);
      expect(text.endsWith("\n")).toBe(true);
      expect(scanText(text)).toEqual({ blocking: [], warnings: [] });
    }
  });
});

describe("createSubject", () => {
  it("names the project, the type and the title", () => {
    expect(createSubject("plan", "alpha", " A new plan ")).toBe("Add alpha plan: A new plan");
    expect(createSubject("doc", "alpha", "Notes")).toBe("Add alpha doc: Notes");
  });

  it("cuts a long one at a word boundary, within 72 characters, without a trailing colon", () => {
    const subject = createSubject("plan", "alpha", "word ".repeat(30));
    expect(subject.length).toBeLessThanOrEqual(72);
    expect(subject.endsWith(" ")).toBe(false);
    expect(createSubject("plan", "a-project-with-a-rather-long-name-indeed-yes", "x")).toBe(
      "Add a-project-with-a-rather-long-name-indeed-yes plan: x",
    );
    // The filing script cuts at the last space inside 72 characters, so a name with none gives "Add".
    expect(createSubject("plan", "a".repeat(80), "Title")).toBe("Add");
  });
});
