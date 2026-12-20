/**
 * @file Tests for the colour scheme server action: it checks the session, stores light or dark,
 * removes the cookie for the system's scheme, and ignores anything else.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

const viewer = vi.hoisted(() => ({ requireUser: vi.fn() }));
const jar = vi.hoisted(() => ({ set: vi.fn(), delete: vi.fn() }));

vi.mock("@/lib/auth/viewer", () => viewer);
vi.mock("next/headers", () => ({
  /**
   * The cookie jar the action writes to.
   * @returns The jar.
   */
  cookies: async () => jar,
}));
vi.mock("@/lib/auth/config", () => ({
  /**
   * A made-up configuration served over HTTPS.
   * @returns The configuration.
   */
  getAuthConfig: () => ({ appOrigin: "https://planshelf.example" }),
}));

import { chooseTheme } from "./theme-action";

/**
 * Makes a form with a `theme` field.
 * @param value - The field's value.
 * @returns The form.
 */
const form = (value: string): FormData => {
  const data = new FormData();
  data.set("theme", value);
  return data;
};

beforeEach(() => {
  viewer.requireUser.mockReset().mockResolvedValue({ id: 1, login: "example-user", avatarUrl: "" });
  jar.set.mockReset();
  jar.delete.mockReset();
});

describe("chooseTheme", () => {
  it.each(["light", "dark"])(
    "stores %s for a year, for every page, over HTTPS when the app is",
    async (choice) => {
      await chooseTheme(form(choice));

      expect(jar.set).toHaveBeenCalledWith("planshelf-theme", choice, {
        path: "/",
        maxAge: 31536000,
        sameSite: "lax",
        secure: true,
      });
    },
  );

  it("removes the cookie for the system's scheme, which is what no cookie means", async () => {
    await chooseTheme(form("system"));

    expect(jar.delete).toHaveBeenCalledWith("planshelf-theme");
    expect(jar.set).not.toHaveBeenCalled();
  });

  it("ignores an unknown choice", async () => {
    await chooseTheme(form("blue"));
    await chooseTheme(new FormData());

    expect(jar.set).not.toHaveBeenCalled();
    expect(jar.delete).not.toHaveBeenCalled();
  });

  it("changes nothing for a signed-out request", async () => {
    viewer.requireUser.mockRejectedValue(new Error("NEXT_REDIRECT"));

    await expect(chooseTheme(form("dark"))).rejects.toThrow("NEXT_REDIRECT");
    expect(jar.set).not.toHaveBeenCalled();
  });
});
