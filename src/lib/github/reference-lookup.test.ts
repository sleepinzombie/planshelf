/**
 * @file Tests for the request's lookup: it exists only when the viewer turned the lookup on, and
 * then it asks GitHub with the viewer's own token.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => ({ lookup: undefined as string | undefined }));
const viewer = vi.hoisted(() => ({ requireAccessToken: vi.fn() }));
const details = vi.hoisted(() => ({ fetchReferenceDetails: vi.fn() }));

vi.mock("@/lib/auth/viewer", () => viewer);
vi.mock("./reference-details", () => details);
vi.mock("next/headers", () => ({
  /**
   * A cookie jar holding only the lookup choice.
   * @returns The jar.
   */
  cookies: async () => ({
    /**
     * Reads a cookie.
     * @param name - The cookie's name.
     * @returns The cookie, or undefined.
     */
    get: (name: string) =>
      name === "planshelf-lookup" && store.lookup ? { value: store.lookup } : undefined,
  }),
}));

import { referenceLookup } from "./reference-lookup";

beforeEach(() => {
  store.lookup = undefined;
  viewer.requireAccessToken.mockReset().mockResolvedValue("made-up-token");
  details.fetchReferenceDetails.mockReset().mockResolvedValue(new Map());
});

describe("referenceLookup", () => {
  it.each([undefined, "", "off", "yes"])("is absent, and reads no token, for %j", async (value) => {
    store.lookup = value;

    expect(await referenceLookup()).toBeUndefined();
    expect(viewer.requireAccessToken).not.toHaveBeenCalled();
  });

  it("asks GitHub with the viewer's token when the lookup is on", async () => {
    store.lookup = "on";
    const references = [{ repo: "example-owner/example-repo", number: 1 }];

    const lookup = await referenceLookup();
    await lookup?.(references);

    expect(details.fetchReferenceDetails).toHaveBeenCalledWith(references, "made-up-token");
  });
});
