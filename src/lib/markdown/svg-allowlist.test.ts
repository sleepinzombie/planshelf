/**
 * @file Tests for which attribute names a diagram may have: the listed ones and `data-` and
 * `aria-` ones, and nothing that could load an address or run script.
 */

import { describe, expect, it } from "vitest";

import { ALLOWED_ATTRIBUTES, ALLOWED_ELEMENTS, allowedAttribute } from "./svg-allowlist";

describe("allowedAttribute", () => {
  it.each(["fill", "viewBox", "data-id", "aria-label", "DATA-x"])("allows %s", (name) => {
    expect(allowedAttribute(name)).toBe(true);
  });

  it.each(["href", "xlink:href", "src", "onload", "onclick", "data-", "aria_x", ""])(
    "refuses %j",
    (name) => {
      expect(allowedAttribute(name)).toBe(false);
    },
  );
});

describe("the lists", () => {
  it("name no element that runs or loads something, and no attribute that names an address or an event", () => {
    for (const bad of ["script", "style", "foreignObject", "iframe", "image", "use"]) {
      expect(ALLOWED_ELEMENTS.has(bad)).toBe(false);
    }
    for (const bad of ["href", "xlink:href", "src", "onload"]) {
      expect(ALLOWED_ATTRIBUTES.has(bad)).toBe(false);
    }
  });
});
