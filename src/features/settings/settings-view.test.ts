/**
 * @file Tests for the Settings page's content: the colour scheme choices work as plain form posts
 * and the current one is marked.
 */

import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { html } from "@/test/render";

import { SettingsView } from "./settings-view";

describe("SettingsView", () => {
  it("offers each scheme as a form post to /theme that returns to the settings", () => {
    const out = html(createElement(SettingsView, { theme: undefined, lookup: null }));

    expect(out).toContain("<h1");
    expect(out.match(/<form [^>]*action="\/theme"/g)).toHaveLength(3);
    for (const choice of ["system", "light", "dark"]) {
      expect(out).toContain(`name="theme" value="${choice}"`);
    }
    expect(out.match(/name="returnTo" value="\/settings"/g)).toHaveLength(3);
  });

  it("marks the stored scheme, and system when none is stored", () => {
    const dark = html(createElement(SettingsView, { theme: "dark", lookup: null }));
    const none = html(createElement(SettingsView, { theme: undefined, lookup: null }));

    expect(dark.match(/aria-current="true"[^>]*>(?:<svg.*?<\/svg>)?Dark/)).not.toBeNull();
    expect(none.match(/aria-current="true"[^>]*>(?:<svg.*?<\/svg>)?System/)).not.toBeNull();
    expect(dark.match(/aria-current="true"/g)).toHaveLength(1);
  });
});

describe("the lookup setting", () => {
  it("is absent when this deployment allows no lookups", () => {
    const out = html(createElement(SettingsView, { theme: undefined, lookup: null }));

    expect(out).not.toContain('name="lookup"');
    expect(out).not.toContain("Show titles and status");
  });

  it("is an off switch that asks for on, when it is off", () => {
    const out = html(createElement(SettingsView, { theme: undefined, lookup: { on: false } }));

    expect(out).toContain("Show titles and status of pull requests and issues");
    expect(out).toContain('name="lookup" value="on"');
    expect(out).toMatch(/<button [^>]*role="switch"[^>]*aria-checked="false"/);
  });

  it("is an on switch that posts off when it is on", () => {
    const out = html(createElement(SettingsView, { theme: undefined, lookup: { on: true } }));

    expect(out).toContain('name="lookup" value="off"');
    expect(out).toMatch(/<button [^>]*role="switch"[^>]*aria-checked="true"/);
  });
});
