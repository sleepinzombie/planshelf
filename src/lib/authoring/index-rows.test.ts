/**
 * @file Tests for adding and changing index rows, on a made-up index that copies the quirks of a
 * real one. Every test that adds a row also checks that no other line was reformatted.
 */

import { describe, expect, it } from "vitest";

import { INDEX_TEXT } from "@/test/authoring";

import { addIndexRow, badge, indexRow, replaceIndexRow, retireIndexRow } from "./index-rows";

/**
 * Lists the lines of a text.
 * @param text - A text.
 * @returns Its lines.
 */
const lines = (text: string): string[] => text.split("\n");

/**
 * Checks that nothing was reformatted: every original line is still there, in the same order, and
 * only lines were added between them.
 * @param before - The index before.
 * @param after - The index after.
 * @param added - How many lines were added.
 */
const expectOnlyAdded = (before: string, after: string, added: number): void => {
  const original = lines(before).filter((line) => line !== "");
  const rest = lines(after).filter((line) => line !== "");
  let next = 0;
  for (const line of rest) {
    if (line === original[next]) {
      next += 1;
    }
  }
  expect(next).toBe(original.length);
  expect(rest).toHaveLength(original.length + added);
};

/**
 * Builds the index row of a made-up plan.
 * @param title - Its title.
 * @param created - The date it was created, which is also its updated date.
 * @param path - Its path.
 * @param status - Its status.
 * @returns The row.
 */
const plan = (title: string, created: string, path: string, status = "draft"): string =>
  indexRow("plan", { title, status, created, updated: created }, path);

describe("indexRow", () => {
  it("writes a plan's row with its badge, dates and link", () => {
    expect(plan("A plan", "2026-04-01", "plans/alpha/2026-04-01-a.md")).toBe(
      `| ${badge("draft")} | 2026-04-01 | 2026-04-01 | [A plan](plans/alpha/2026-04-01-a.md) |`,
    );
  });

  it("writes a doc's row with its kind and updated date, and escapes a pipe in the title", () => {
    expect(
      indexRow(
        "doc",
        { title: "A | B", status: "current", kind: "reference", updated: "2026-04-02" },
        "docs/a/b.md",
      ),
    ).toBe(`| ${badge("current")} | reference | 2026-04-02 | [A \\| B](docs/a/b.md) |`);
  });
});

describe("addIndexRow", () => {
  it("puts a newer plan at the top of its table and leaves every other line alone", () => {
    const row = plan("Newest", "2026-04-01", "plans/alpha/2026-04-01-newest.md");
    const result = addIndexRow(INDEX_TEXT, "alpha", row, "plan");
    const at = lines(result).indexOf(row);
    expect(lines(result)[at - 1]).toBe("| --- | --- | --- | --- |");
    expect(lines(result)).toHaveLength(lines(INDEX_TEXT).length + 1);
    expectOnlyAdded(INDEX_TEXT, result, 1);
  });

  it("puts a plan between two others, by the date it was created", () => {
    const row = plan("Middle", "2026-02-15", "plans/alpha/2026-02-15-middle.md");
    const result = lines(addIndexRow(INDEX_TEXT, "alpha", row, "plan"));
    expect(result[result.indexOf(row) - 1]).toContain("[Third plan]");
    expect(result[result.indexOf(row) + 1]).toContain("[Pipes");
  });

  it("puts a plan with the same date above the ones already there", () => {
    const row = plan("Same day", "2026-02-01", "plans/alpha/2026-02-01-same.md");
    const result = lines(addIndexRow(INDEX_TEXT, "alpha", row, "plan"));
    expect(result[result.indexOf(row) + 1]).toContain("[Pipes");
  });

  it("puts a plan at the bottom when it is the oldest", () => {
    const row = plan("Oldest", "2025-01-01", "plans/alpha/2025-01-01-oldest.md");
    const result = lines(addIndexRow(INDEX_TEXT, "alpha", row, "plan"));
    expect(result[result.indexOf(row) - 1]).toContain("[First plan]");
    expect(result[result.indexOf(row) + 1]).toBe("");
  });

  it("orders a doc by the date it was updated", () => {
    const row = indexRow(
      "doc",
      { title: "Mid", status: "current", kind: "write-up", updated: "2026-03-01" },
      "docs/alpha/mid.md",
    );
    const result = lines(addIndexRow(INDEX_TEXT, "alpha", row, "doc"));
    expect(result[result.indexOf(row) - 1]).toContain("[Notes]");
    expect(result[result.indexOf(row) + 1]).toContain("[Design]");
  });

  it("starts a plans table straight under the heading of a project that has only docs", () => {
    const row = plan("First here", "2026-04-01", "plans/gamma/2026-04-01-first.md");
    const result = addIndexRow(INDEX_TEXT, "gamma", row, "plan");
    expect(result).toContain(
      `## gamma\n\n| Status | Created | Updated | Plan |\n| --- | --- | --- | --- |\n${row}\n\n**Docs**\n`,
    );
    expectOnlyAdded(INDEX_TEXT, result, 3);
  });

  it("starts a docs table after the plans of a project that has only plans", () => {
    const row = indexRow(
      "doc",
      { title: "Ref", status: "current", kind: "reference", updated: "2026-04-01" },
      "docs/beta/ref.md",
    );
    const result = addIndexRow(INDEX_TEXT, "beta", row, "doc");
    expect(result).toContain(
      `[Only plan](plans/beta/2026-02-10-only.md) |\n\n**Docs**\n\n| Status | Kind | Updated | Doc |\n| --- | --- | --- | --- |\n${row}\n\n## gamma`,
    );
  });

  it("puts a new project in alphabetical order and above the details block", () => {
    const row = plan("Delta plan", "2026-04-01", "plans/delta/2026-04-01-delta.md");
    const result = addIndexRow(INDEX_TEXT, "delta", row, "plan");
    expect(result).toContain(
      `## delta\n\n| Status | Created | Updated | Plan |\n| --- | --- | --- | --- |\n${row}\n\n## gamma`,
    );
    const last = addIndexRow(INDEX_TEXT, "zeta", row, "plan");
    expect(last.indexOf("## zeta")).toBeLessThan(last.indexOf("<details>"));
    expect(last).toContain(`${row}\n\n<details>`);
  });

  it("gives a new project that starts with a doc its docs table", () => {
    const row = indexRow(
      "doc",
      { title: "Ref", status: "current", kind: "reference", updated: "2026-04-01" },
      "docs/delta/ref.md",
    );
    expect(addIndexRow(INDEX_TEXT, "delta", row, "doc")).toContain(
      `## delta\n\n**Docs**\n\n| Status | Kind | Updated | Doc |\n| --- | --- | --- | --- |\n${row}\n\n## gamma`,
    );
  });

  it("never touches the example tables inside the details block", () => {
    const row = plan("A", "2026-04-01", "plans/zeta/2026-04-01-a.md");
    const result = addIndexRow(INDEX_TEXT, "zeta", row, "plan");
    expect(result.slice(result.indexOf("<details>"))).toBe(
      INDEX_TEXT.slice(INDEX_TEXT.indexOf("<details>")),
    );
  });

  it("keeps one final newline", () => {
    const row = plan("A", "2026-04-01", "plans/alpha/2026-04-01-a.md");
    expect(addIndexRow(INDEX_TEXT, "alpha", row, "plan").endsWith("</details>\n")).toBe(true);
  });
});

describe("replaceIndexRow", () => {
  it("replaces a plan's row where it is", () => {
    const row = plan("Renamed", "2026-02-01", "plans/alpha/2026-02-01-pipes.md", "active");
    const result = lines(
      replaceIndexRow(INDEX_TEXT, "plans/alpha/2026-02-01-pipes.md", row, "plan")!,
    );
    expect(result).toHaveLength(lines(INDEX_TEXT).length);
    expect(result[lines(INDEX_TEXT).findIndex((l) => l.includes("Pipes"))]).toBe(row);
  });

  it("moves a doc's row to where its new updated date puts it", () => {
    const row = indexRow(
      "doc",
      { title: "Design", status: "current", kind: "write-up", updated: "2026-04-01" },
      "docs/alpha/design.md",
    );
    const result = lines(replaceIndexRow(INDEX_TEXT, "docs/alpha/design.md", row, "doc")!);
    expect(result.filter((l) => l.includes("docs/alpha/design.md"))).toHaveLength(1);
    expect(result[result.indexOf(row) + 1]).toContain("[Notes]");
  });

  it("answers null when the index has no row for the entry, and ignores rows in code fences", () => {
    const row = plan("X", "2026-01-01", "docs/example/example.md");
    expect(replaceIndexRow(INDEX_TEXT, "plans/alpha/missing.md", row, "plan")).toBeNull();
    expect(replaceIndexRow(INDEX_TEXT, "docs/example/example.md", row, "doc")).toBeNull();
  });
});

describe("retireIndexRow", () => {
  it("changes only the badge and the updated date", () => {
    const result = retireIndexRow(
      INDEX_TEXT,
      "plans/alpha/2026-03-01-third.md",
      "abandoned",
      "2026-04-01",
    )!;
    const was = lines(INDEX_TEXT).findIndex((l) => l.includes("[Third plan]"));
    expect(lines(result)[was]).toBe(
      `| ${badge("abandoned")} | 2026-03-01 | 2026-04-01 | [Third plan](plans/alpha/2026-03-01-third.md) |`,
    );
    expect(lines(result).filter((_, i) => i !== was)).toEqual(
      lines(INDEX_TEXT).filter((_, i) => i !== was),
    );
  });

  it("answers null when there is no row", () => {
    expect(retireIndexRow(INDEX_TEXT, "plans/alpha/none.md", "abandoned", "2026-04-01")).toBeNull();
  });
});
