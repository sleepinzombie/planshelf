/**
 * @file Tests for the lookup server action: it checks the session, stores "on" and removes the
 * cookie for "off", and ignores anything else.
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

import { setLookup } from "./lookup-action";

/**
 * Makes a form with a `lookup` field.
 * @param value - The field's value.
 * @returns The form.
 */
const form = (value: string): FormData => {
  const data = new FormData();
  data.set("lookup", value);
  return data;
};

beforeEach(() => {
  viewer.requireUser.mockReset().mockResolvedValue({ id: 1, login: "example-user", avatarUrl: "" });
  jar.set.mockReset();
  jar.delete.mockReset();
});

describe("setLookup", () => {
  it("stores on for a year, for every page, over HTTPS when the app is", async () => {
    await setLookup(form("on"));

    expect(jar.set).toHaveBeenCalledWith("planshelf-lookup", "on", {
      path: "/",
      maxAge: 31536000,
      sameSite: "lax",
      secure: true,
    });
  });

  it("removes the cookie for off, which is what no cookie means", async () => {
    await setLookup(form("off"));

    expect(jar.delete).toHaveBeenCalledWith("planshelf-lookup");
    expect(jar.set).not.toHaveBeenCalled();
  });

  it("ignores an unknown choice", async () => {
    await setLookup(form("maybe"));
    await setLookup(new FormData());

    expect(jar.set).not.toHaveBeenCalled();
    expect(jar.delete).not.toHaveBeenCalled();
  });

  it("changes nothing for a signed-out request", async () => {
    viewer.requireUser.mockRejectedValue(new Error("NEXT_REDIRECT"));

    await expect(setLookup(form("on"))).rejects.toThrow("NEXT_REDIRECT");
    expect(jar.set).not.toHaveBeenCalled();
  });
});
