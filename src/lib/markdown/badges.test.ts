/**
 * @file Tests for turning the address of a static badge into the text and colour the app draws it
 * with.
 */

import { describe, expect, it } from "vitest";

import { BADGE_COLOURS, badgeColour, parseBadge } from "./badges";

describe("parseBadge", () => {
  /**
   * Reads a badge from an address.
   * @param address - The address.
   * @returns The badge, or null.
   */
  const badge = (address: string) => parseBadge(new URL(address));

  it.each([
    [
      "https://img.shields.io/badge/status-active-2EA043",
      { label: "status", message: "active", colour: "brightgreen" },
    ],
    [
      "https://img.shields.io/badge/status-active-2EA043.svg",
      { label: "status", message: "active", colour: "brightgreen" },
    ],
    ["https://img.shields.io/badge/-draft-6E7781", { label: "", message: "draft", colour: "gray" }],
    [
      "https://img.shields.io/badge/visibility-private-24292f?logo=github",
      { label: "visibility", message: "private", colour: "black" },
    ],
    [
      "https://img.shields.io/badge/just%20text-blue",
      { label: "", message: "just text", colour: "blue" },
    ],
    ["https://img.shields.io/badge/only-text", { label: "", message: "only", colour: "lightgrey" }],
    [
      "https://img.shields.io/badge/a__b--c_d-e--f-red",
      { label: "a_b-c d", message: "e-f", colour: "red" },
    ],
    [
      "https://img.shields.io/badge/label-one-two-orange",
      { label: "label", message: "one-two", colour: "orange" },
    ],
    [
      "https://img.shields.io/static/v1?label=build&message=passing&color=success",
      { label: "build", message: "passing", colour: "brightgreen" },
    ],
  ])("draws %s", (address, expected) => {
    expect(badge(address)).toEqual(expected);
  });

  it.each([
    ["another host", "https://shields.example/badge/a-b-red"],
    ["a look-alike host", "https://img.shields.io.evil.example/badge/a-b-red"],
    [
      "a badge that asks a service for its value",
      "https://img.shields.io/github/stars/example/repo",
    ],
    ["plain HTTP", "http://img.shields.io/badge/a-b-red"],
    ["no message", "https://img.shields.io/badge/-"],
    ["an empty message", "https://img.shields.io/static/v1?label=a&message="],
    ["an encoding that is not valid", "https://img.shields.io/badge/%E0%A4%A-b-red"],
  ])("does not draw %s", (_, address) => {
    expect(badge(address)).toBeNull();
  });

  it("cuts long text and removes control characters", () => {
    const drawn = badge(`https://img.shields.io/badge/${"x".repeat(200)}-a%00b%0Ac-red`);

    expect(drawn?.label).toHaveLength(60);
    expect(drawn?.message).toBe("abc");
  });
});

describe("badgeColour", () => {
  it.each([
    ["brightgreen", "brightgreen"],
    ["BrightGreen", "brightgreen"],
    ["success", "brightgreen"],
    ["important", "orange"],
    ["critical", "red"],
    ["grey", "lightgrey"],
    ["inactive", "lightgrey"],
    ["not-a-colour", "lightgrey"],
    ["", "lightgrey"],
    ["F00", "red"],
    ["#1F6FEB", "blue"],
    ["000000", "black"],
  ])("gives %j the colour %j", (value, expected) => {
    expect(badgeColour(value)).toBe(expected);
  });

  it("only ever picks a colour the stylesheet has", () => {
    for (let n = 0; n < 4096; n += 37) {
      expect(Object.keys(BADGE_COLOURS)).toContain(badgeColour(n.toString(16).padStart(6, "0")));
    }
  });
});
