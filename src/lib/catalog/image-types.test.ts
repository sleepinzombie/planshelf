/**
 * @file Tests for which type each kind of image is served as. The type comes from the extension
 * and never from the file, so a file cannot choose how a browser treats it.
 */

import { describe, expect, it } from "vitest";

import { imageTypeOf } from "./image-types";

describe("imageTypeOf", () => {
  it.each([
    ["a.png", "image/png"],
    ["a.PNG", "image/png"],
    ["dir/a.b.jpeg", "image/jpeg"],
    ["a.jpg", "image/jpeg"],
    ["a.gif", "image/gif"],
    ["a.webp", "image/webp"],
    ["a.avif", "image/avif"],
    ["assets/Banner.SVG", "image/svg+xml"],
  ])("serves %s as %s", (path, type) => {
    expect(imageTypeOf(path)).toBe(type);
  });

  it.each([
    "a.html",
    "a.htm",
    "a.js",
    "a.mjs",
    "a.css",
    "a.xml",
    "a.json",
    "a.md",
    "a.pdf",
    "a.png.html",
    "a",
    "a.",
    ".png",
    "png",
    "a.constructor",
    "a.__proto__",
    "a.toString",
  ])("does not serve %s, so a file cannot choose how a browser treats it", (path) => {
    // ".png" is a file whose whole name is an extension, which is still a picture's extension.
    expect(imageTypeOf(path)).toBe(path === ".png" ? "image/png" : null);
  });
});
