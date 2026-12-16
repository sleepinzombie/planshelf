/**
 * @file Tests for the profile picture address.
 */

import { describe, expect, it } from "vitest";

import { AVATAR_HOST, avatarUrl } from "./avatar";

describe("avatarUrl", () => {
  it("points at the avatar host with the numeric ID and a size", () => {
    expect(avatarUrl(42)).toBe(`${AVATAR_HOST}/u/42?s=80`);
  });
});
