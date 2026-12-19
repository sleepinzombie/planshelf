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
    const out = html(createElement(SettingsView, { theme: undefined }));

    expect(out).toContain("<h1");
    expect(out.match(/<form [^>]*action="\/theme"/g)).toHaveLength(3);
    for (const choice of ["system", "light", "dark"]) {
      expect(out).toContain(`name="theme" value="${choice}"`);
    }
    expect(out.match(/name="returnTo" value="\/settings"/g)).toHaveLength(3);
  });

  it("marks the stored scheme, and system when none is stored", () => {
    const dark = html(createElement(SettingsView, { theme: "dark" }));
    const none = html(createElement(SettingsView, { theme: undefined }));

    expect(dark.match(/aria-current="true"[^>]*>(?:<svg.*?<\/svg>)?Dark/)).not.toBeNull();
    expect(none.match(/aria-current="true"[^>]*>(?:<svg.*?<\/svg>)?System/)).not.toBeNull();
    expect(dark.match(/aria-current="true"/g)).toHaveLength(1);
  });
});
