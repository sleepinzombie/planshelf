/**
 * @file Tests for the Settings page: it checks the session itself, so a signed-out request is
 * sent to sign-in and nothing is rendered, and a signed-in one shows the stored colour scheme.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

const viewer = vi.hoisted(() => ({ requireUser: vi.fn() }));
const store = vi.hoisted(() => ({ theme: undefined as string | undefined }));

vi.mock("@/lib/auth/viewer", () => viewer);
vi.mock("next/headers", () => ({
  /**
   * A cookie jar holding only the stored scheme.
   * @returns The jar.
   */
  cookies: async () => ({
    /**
     * Reads a cookie.
     * @param name - The cookie's name.
     * @returns The cookie, or undefined.
     */
    get: (name: string) =>
      name === "planshelf-theme" && store.theme ? { value: store.theme } : undefined,
  }),
}));

import Settings from "./page";

beforeEach(() => {
  viewer.requireUser.mockReset();
  store.theme = undefined;
});

describe("the Settings page", () => {
  it("renders the settings for a signed-in viewer, with the stored scheme", async () => {
    viewer.requireUser.mockResolvedValue({ id: 1, login: "example-user", avatarUrl: "" });
    store.theme = "dark";

    const page = await Settings();

    expect(page.props).toEqual({ theme: "dark" });
  });

  it("sends a signed-out viewer to sign-in instead of rendering", async () => {
    viewer.requireUser.mockRejectedValue(new Error("NEXT_REDIRECT"));

    await expect(Settings()).rejects.toThrow("NEXT_REDIRECT");
  });
});
