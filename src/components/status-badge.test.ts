/**
 * @file Tests for the label that shows a plan's or doc's status.
 */

import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { html } from "@/test/render";

import { StatusBadge } from "./status-badge";

describe("StatusBadge", () => {
  it("shows a known status in its own colour, and anything else in red", () => {
    expect(html(createElement(StatusBadge, { status: "active", known: true }))).toContain(
      "bg-ok/15",
    );
    expect(html(createElement(StatusBadge, { status: "active", known: false }))).toContain(
      "bg-bad/15",
    );
    expect(html(createElement(StatusBadge, { status: "wip", known: true }))).toContain("bg-bad/15");
    expect(html(createElement(StatusBadge, { status: "", known: false }))).toContain("no status");
  });
});
