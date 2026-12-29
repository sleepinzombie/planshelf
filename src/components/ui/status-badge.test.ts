/**
 * @file Tests for the label that shows a plan's or doc's status.
 */

import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { html } from "@/test/render";

import { StatusBadge } from "./status-badge";

describe("StatusBadge", () => {
  /**
   * Renders a status.
   * @param status - The status text.
   * @param known - Whether the entry's type can have it.
   * @returns The HTML.
   */
  const badge = (status: string, known: boolean): string =>
    html(createElement(StatusBadge, { status, known }));

  it("puts a dot in the status's own colour before its name", () => {
    expect(badge("active", true)).toMatch(
      /<span aria-hidden="true" class="[^"]*bg-ok"><\/span>active/,
    );
    expect(badge("active", true)).not.toContain("text-bad");
  });

  it("tells a plan in progress from a doc that is up to date by colour", () => {
    expect(badge("current", true)).not.toContain("bg-ok");
  });

  it("shows anything it does not know in red, and says when there is no status", () => {
    expect(badge("active", false)).toContain("bg-bad");
    expect(badge("active", false)).toContain("text-bad");
    expect(badge("wip", true)).toContain("bg-bad");
    expect(badge("", false)).toContain("no status");
  });
});
