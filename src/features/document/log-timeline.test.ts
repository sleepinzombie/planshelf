/**
 * @file Tests for a document's log as a timeline: its days, its tags and what is picked out.
 */

import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { NO_REPO } from "@/lib/markdown/context";
import type { LogEntry } from "@/lib/markdown/log";
import { html } from "@/test/render";

import { LogTimeline } from "./log-timeline";

/**
 * Renders the timeline for some entries.
 * @param entries - The log's entries, in file order.
 * @returns The HTML.
 */
const timeline = (entries: LogEntry[]): string =>
  html(createElement(LogTimeline, { entries, context: NO_REPO }));

describe("LogTimeline", () => {
  it("lists the days newest first, with a heading and a count for each", () => {
    const out = timeline([
      { date: "2026-01-01", body: "first" },
      { date: "2026-01-02", body: "second a" },
      { date: "2026-01-02", body: "second b" },
    ]);

    expect(out.indexOf("2 January 2026")).toBeLessThan(out.indexOf("1 January 2026"));
    expect(out).toContain("2 entries");
    expect(out).toContain("1 entry");
    expect(out.indexOf("second b")).toBeLessThan(out.indexOf("second a"));
    expect(out).toContain("<h2");
  });

  it("labels entries with what they record and shows the version of a release", () => {
    const out = timeline([
      { date: "2026-01-01", body: "we decided to wait" },
      { date: "2026-01-02", body: "`v1.2.0` released and the pull request merged" },
    ]);

    expect(out).toContain(">Decision<");
    expect(out).toContain(">Release v1.2.0<");
    expect(out).toContain(">Merged<");
  });

  it("picks a release out with colour, and an ordinary entry is not", () => {
    expect(timeline([{ date: "2026-01-02", body: "v1.0.0 released" }])).toContain("border-ok/40");
    expect(timeline([{ date: "2026-01-02", body: "plain" }])).not.toContain("border-ok/40");
  });

  it("puts entries with no date under a heading of their own, last", () => {
    const out = timeline([
      { date: null, body: "a note" },
      { date: "2026-01-02", body: "dated" },
    ]);

    expect(out.indexOf("2 January 2026")).toBeLessThan(out.indexOf("No date"));
    expect(out).toContain("a note");
  });

  it("shows all of an entry before a script runs, with no control to show more", () => {
    const out = timeline([{ date: "2026-01-02", body: "line\n".repeat(10) }]);

    expect(out).not.toContain("Show more");
    expect(out).not.toContain("max-h-[3lh]");
  });

  it("renders entry text through the Markdown pipeline, so a script in it does nothing", () => {
    const out = timeline([{ date: "2026-01-02", body: "<script>alert(1)</script> text" }]);

    expect(out).not.toContain("<script");
  });
});
