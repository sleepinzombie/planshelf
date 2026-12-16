/**
 * @file Tests for the progress bar: that it says how far along it is to people who cannot see it,
 * that a known value fills the track by that share and is kept within it, and that an unknown one
 * moves a segment along it and stands still for people who ask for less motion.
 */

import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { html } from "@/test/render";

import { ProgressBar } from "./progress-bar";

/**
 * Renders a bar.
 * @param value - How far along it is, or null when that is not known.
 * @returns The HTML.
 */
const bar = (value: number | null): string =>
  html(createElement(ProgressBar, { value, label: "Tasks done", className: "w-20" }));

describe("ProgressBar", () => {
  it("is a progress bar with a label and the share that is done as a percentage", () => {
    const out = bar(0.4);

    expect(out).toContain('role="progressbar"');
    expect(out).toContain('aria-label="Tasks done"');
    expect(out).toContain('aria-valuenow="40"');
    expect(out).toContain('aria-valuemin="0"');
    expect(out).toContain('aria-valuemax="100"');
  });

  it("fills the track by the share that is done, in the colour of the app", () => {
    expect(bar(0.4)).toMatch(/<rect width="40" height="8" class="fill-accent"/);
    expect(bar(0)).toMatch(/<rect width="0"/);
    expect(bar(1)).toMatch(/<rect width="100"/);
  });

  it("keeps a value that is out of range inside the track", () => {
    expect(bar(1.7)).toContain('aria-valuenow="100"');
    expect(bar(1.7)).toMatch(/<rect width="100"/);
    expect(bar(-3)).toContain('aria-valuenow="0"');
  });

  it("moves a segment along the track when the progress is not known, and does not claim a value", () => {
    const out = bar(null);

    expect(out).not.toContain("aria-valuenow");
    expect(out).toContain("animate-indeterminate");
    expect(out).toContain("motion-reduce:animate-none");
  });

  it("is laid out by the classes it is given, on a rounded track", () => {
    const out = bar(0.5);

    expect(out).toContain("w-20");
    expect(out).toContain("rounded-full");
    expect(out).toContain("bg-raised");
  });

  it("draws everything with attributes and classes, because inline styles are not allowed", () => {
    expect(bar(0.5)).not.toContain("style=");
    expect(bar(null)).not.toContain("style=");
  });
});
