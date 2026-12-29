/**
 * @file Tests for the Settings page's content: the colour scheme choices work as plain form posts
 * and the current one is marked.
 */

import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { html } from "@/test/render";

import { SettingsView } from "./settings-view";

describe("SettingsView", () => {
  it("offers each scheme as its own form", () => {
    const out = html(
      createElement(SettingsView, { theme: undefined, lookupOn: false, watchMode: "off" }),
    );

    expect(out).toContain("<h1");
    expect(out.match(/name="theme" value="/g)).toHaveLength(3);
    for (const choice of ["system", "light", "dark"]) {
      expect(out).toContain(`name="theme" value="${choice}"`);
    }
  });

  it("marks the stored scheme, and system when none is stored", () => {
    const dark = html(
      createElement(SettingsView, { theme: "dark", lookupOn: false, watchMode: "off" }),
    );
    const none = html(
      createElement(SettingsView, { theme: undefined, lookupOn: false, watchMode: "off" }),
    );

    expect(dark.match(/aria-current="true"[^>]*>(?:<svg.*?<\/svg>)?Dark/)).not.toBeNull();
    expect(none.match(/aria-current="true"[^>]*>(?:<svg.*?<\/svg>)?System/)).not.toBeNull();
    const scheme = dark.slice(0, dark.indexOf("</section>"));
    expect(scheme.match(/aria-current="true"/g)).toHaveLength(1);
  });
});

describe("the watch setting", () => {
  it("offers the three choices as their own forms, with the one in force marked", () => {
    const out = html(
      createElement(SettingsView, { theme: "dark", lookupOn: false, watchMode: "dot" }),
    );

    for (const mode of ["off", "dot", "auto"]) {
      expect(out).toContain(`name="watch" value="${mode}"`);
    }
    expect(out).toMatch(/aria-current="true"[^>]*>Show a dot/);
    expect(out).toMatch(/aria-current="true"[^>]*>30 seconds/);
  });

  it("gives a guide to what each interval costs, even before checking is turned on", () => {
    const out = html(
      createElement(SettingsView, { theme: undefined, lookupOn: false, watchMode: "off" }),
    );

    expect(out).toMatch(/30 seconds<\/th><td[^>]*>120<\/td><td[^>]*>6%<\/td><td[^>]*>17%/);
    expect(out).toMatch(/5 minutes<\/th><td[^>]*>12<\/td><td[^>]*>under 1%<\/td><td[^>]*>2%/);
  });

  it("offers no interval when nothing is checked", () => {
    const out = html(
      createElement(SettingsView, { theme: undefined, lookupOn: false, watchMode: "off" }),
    );

    expect(out).not.toContain('name="every"');
  });
});

describe("the About group", () => {
  it("says the version and links to the changelog", () => {
    const out = html(
      createElement(SettingsView, {
        theme: undefined,
        lookupOn: false,
        watchMode: "off",
        version: "1.2.3",
      }),
    );

    expect(out).toContain("Planshelf 1.2.3");
    expect(out).toMatch(/<a [^>]*href="\/changelog"/);
  });
});

describe("the lookup setting", () => {
  it("is always offered, whatever the deployment", () => {
    const out = html(
      createElement(SettingsView, { theme: undefined, lookupOn: false, watchMode: "off" }),
    );

    expect(out).toContain("Ones GitHub will not show you stay as they are");
  });

  it("is an off switch that asks for on, when it is off", () => {
    const out = html(
      createElement(SettingsView, { theme: undefined, lookupOn: false, watchMode: "off" }),
    );

    expect(out).toContain("Show titles and status of pull requests and issues");
    expect(out).toContain('name="lookup" value="on"');
    expect(out).toMatch(/<button [^>]*role="switch"[^>]*aria-checked="false"/);
  });

  it("is an on switch that posts off when it is on", () => {
    const out = html(
      createElement(SettingsView, { theme: undefined, lookupOn: true, watchMode: "off" }),
    );

    expect(out).toContain('name="lookup" value="off"');
    expect(out).toMatch(/<button [^>]*role="switch"[^>]*aria-checked="true"/);
  });
});
