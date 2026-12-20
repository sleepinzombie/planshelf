/**
 * @file Tests for the switch: it tells assistive technology its state, submits a form, and keeps
 * its label inside the button.
 */

import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { html } from "@/test/render";

import { Switch } from "./switch";

describe("Switch", () => {
  it("is a submit button with the switch role and its state", () => {
    const off = html(createElement(Switch, { on: false }, "Show titles"));
    const on = html(createElement(Switch, { on: true }, "Show titles"));

    expect(off).toMatch(/<button [^>]*type="submit"[^>]*role="switch"[^>]*aria-checked="false"/);
    expect(on).toContain('aria-checked="true"');
  });

  it("keeps the label inside the button and the drawing out of the accessibility tree", () => {
    const out = html(createElement(Switch, { on: false }, "Show titles"));

    expect(out).toMatch(/<button [^>]*>.*<span>Show titles<\/span><\/button>/);
    expect(out).toContain('<span aria-hidden="true"');
  });

  it("passes other button attributes on, but never lets them change the role", () => {
    const out = html(
      createElement(
        Switch,
        { on: true, name: "lookup", value: "off", role: "button" } as never,
        "x",
      ),
    );

    expect(out).toContain('name="lookup"');
    expect(out).toContain('role="switch"');
    expect(out).not.toContain('role="button"');
  });
});
