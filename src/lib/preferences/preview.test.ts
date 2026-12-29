/**
 * @file Tests for the stored choice of a preview beside the list.
 */

import { describe, expect, it } from "vitest";

import { PREVIEW_COOKIE, isPreviewOn, previewCookie } from "./preview";

describe("isPreviewOn", () => {
  it("is off only for the stored word, and on for anything else", () => {
    expect(isPreviewOn("off")).toBe(false);
    expect(isPreviewOn(undefined)).toBe(true);
    expect(isPreviewOn("")).toBe(true);
    expect(isPreviewOn("<script>")).toBe(true);
  });
});

describe("previewCookie", () => {
  it("stores a preview that is off for a year, and only over HTTPS when the page is", () => {
    expect(previewCookie(false, true)).toBe(
      `${PREVIEW_COOKIE}=off; Path=/; Max-Age=31536000; SameSite=Lax; Secure`,
    );
  });

  it("removes the cookie when the preview is turned on, since on is what no cookie means", () => {
    expect(previewCookie(true, false)).toBe(`${PREVIEW_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`);
  });
});
