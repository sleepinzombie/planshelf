/**
 * @file Tests for the Settings page: it checks the session itself, so a signed-out request is
 * sent to sign-in and nothing is rendered, and a signed-in one shows the stored colour scheme.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

const viewer = vi.hoisted(() => ({ requireUser: vi.fn() }));
const store = vi.hoisted(() => ({
  theme: undefined as string | undefined,
  lookup: undefined as string | undefined,
}));

vi.mock("@/lib/auth/viewer", () => viewer);
vi.mock("next/headers", () => ({
  /**
   * A cookie jar holding only the stored choices.
   * @returns The jar.
   */
  cookies: async () => ({
    /**
     * Reads a cookie.
     * @param name - The cookie's name.
     * @returns The cookie, or undefined.
     */
    get: (name: string) => {
      const value = { "planshelf-theme": store.theme, "planshelf-lookup": store.lookup }[name];
      return value ? { value } : undefined;
    },
  }),
}));

import Settings from "./page";

beforeEach(() => {
  viewer.requireUser.mockReset();
  store.theme = undefined;
  store.lookup = undefined;
});

describe("the Settings page", () => {
  it("renders the settings for a signed-in viewer, with the stored scheme", async () => {
    viewer.requireUser.mockResolvedValue({ id: 1, login: "example-user", avatarUrl: "" });
    store.theme = "dark";

    const page = await Settings();

    expect(page.props).toEqual({
      theme: "dark",
      lookupOn: false,
      watchMode: "off",
      watchEvery: 30,
      version: expect.stringMatching(/^\d+\.\d+\.\d+$/),
    });
  });

  it("shows the lookup switch off until it is chosen, then on", async () => {
    viewer.requireUser.mockResolvedValue({ id: 1, login: "example-user", avatarUrl: "" });

    expect((await Settings()).props.lookupOn).toBe(false);

    store.lookup = "on";

    expect((await Settings()).props.lookupOn).toBe(true);

    store.lookup = "yes";

    expect((await Settings()).props.lookupOn).toBe(false);
  });

  it("sends a signed-out viewer to sign-in instead of rendering", async () => {
    viewer.requireUser.mockRejectedValue(new Error("NEXT_REDIRECT"));

    await expect(Settings()).rejects.toThrow("NEXT_REDIRECT");
  });
});
