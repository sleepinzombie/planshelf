/**
 * @file Tests for the Changelog page's content.
 */

import { createElement } from "react";
import { describe, expect, it } from "vitest";

import type { Release } from "@/lib/changelog/changelog";
import { html } from "@/test/render";

import { ChangelogView } from "./changelog-view";

const group = { title: "Added", body: "- Search. [#1](https://example.test/1)\n" };
const releases: Release[] = [
  { version: null, date: null, groups: [group] },
  { version: "1.1.0", date: "2026-02-02", groups: [group] },
  { version: "1.0.0", date: "2026-01-01", groups: [group] },
];

describe("ChangelogView", () => {
  const out = html(createElement(ChangelogView, { releases, version: "1.1.0" }));

  it("gives each release an anchor, its date and a link to it on GitHub", () => {
    expect(out).toContain('id="unreleased"');
    expect(out).toContain('id="v1.1.0"');
    expect(out).toContain("2 February 2026");
    expect(out.match(/releases\/tag\/v1\.[01]\.0"/g)).toHaveLength(2);
    expect(out).toContain('href="https://example.test/1"');
  });

  it("marks only the running version", () => {
    expect(out.match(/>Current</g)).toHaveLength(1);
    expect(out.indexOf(">Current<")).toBeGreaterThan(out.indexOf('id="v1.1.0"'));
    expect(out.indexOf(">Current<")).toBeLessThan(out.indexOf('id="v1.0.0"'));
  });
});
