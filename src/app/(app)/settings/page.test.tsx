/**
 * @file Tests for the Settings page: it checks the session itself, so a signed-out request is
 * sent to sign-in and nothing is rendered, and a signed-in one shows the stored colour scheme.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

const viewer = vi.hoisted(() => ({ requireUser: vi.fn() }));
const store = vi.hoisted(() => ({
  theme: undefined as string | undefined,
  lookup: undefined as string | undefined,
  available: false,
}));

vi.mock("@/lib/auth/viewer", () => viewer);
vi.mock("@/lib/github/lookup-config", () => ({
  /**
   * Whether the made-up deployment allows lookups.
   * @returns The test's switch.
   */
  isLookupAvailable: () => store.available,
}));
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
  store.available = false;
});

describe("the Settings page", () => {
  it("renders the settings for a signed-in viewer, with the stored scheme", async () => {
    viewer.requireUser.mockResolvedValue({ id: 1, login: "example-user", avatarUrl: "" });
    store.theme = "dark";

    const page = await Settings();

    expect(page.props).toEqual({ theme: "dark", lookup: null });
  });

  it("offers the lookup only where it is allowed, and off until it is chosen", async () => {
    viewer.requireUser.mockResolvedValue({ id: 1, login: "example-user", avatarUrl: "" });
    store.available = true;

    expect((await Settings()).props.lookup).toEqual({ on: false });

    store.lookup = "on";

    expect((await Settings()).props.lookup).toEqual({ on: true });

    store.available = false;

    expect((await Settings()).props.lookup).toBeNull();
  });

  it("sends a signed-out viewer to sign-in instead of rendering", async () => {
    viewer.requireUser.mockRejectedValue(new Error("NEXT_REDIRECT"));

    await expect(Settings()).rejects.toThrow("NEXT_REDIRECT");
  });
});
