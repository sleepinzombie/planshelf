/**
 * @file Tests for the watch server action: it checks the session, stores "dot" or "auto", removes
 * the cookie for "off", and ignores anything else.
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

import { setWatch, setWatchEvery } from "./watch-action";

/**
 * Makes a form with a `watch` field.
 * @param value - The field's value.
 * @returns The form.
 */
const form = (value: string): FormData => {
  const data = new FormData();
  data.set("watch", value);
  return data;
};

beforeEach(() => {
  viewer.requireUser.mockReset().mockResolvedValue({ id: 1, login: "example-user", avatarUrl: "" });
  jar.set.mockReset();
  jar.delete.mockReset();
});

describe("setWatch", () => {
  it("stores a choice that watches", async () => {
    await setWatch(form("auto"));

    expect(jar.set).toHaveBeenCalledWith("planshelf-watch", "auto", {
      path: "/",
      maxAge: 31536000,
      sameSite: "lax",
      secure: true,
    });
  });

  it("removes the cookie for off, which is what no cookie means", async () => {
    await setWatch(form("off"));

    expect(jar.delete).toHaveBeenCalledWith("planshelf-watch");
    expect(jar.set).not.toHaveBeenCalled();
  });

  it("changes nothing for an unknown choice or a signed-out request", async () => {
    await setWatch(form("always"));
    viewer.requireUser.mockRejectedValue(new Error("NEXT_REDIRECT"));
    await expect(setWatch(form("auto"))).rejects.toThrow("NEXT_REDIRECT");

    expect(jar.set).not.toHaveBeenCalled();
    expect(jar.delete).not.toHaveBeenCalled();
  });
});

describe("setWatchEvery", () => {
  /**
   * Makes a form with an `every` field.
   * @param value - The field's value.
   * @returns The form.
   */
  const every = (value: string): FormData => {
    const data = new FormData();
    data.set("every", value);
    return data;
  };

  it("stores only an offered interval, and removes the cookie for the default", async () => {
    await setWatchEvery(every("1"));
    expect(jar.set).not.toHaveBeenCalled();

    await setWatchEvery(every("300"));
    expect(jar.set).toHaveBeenCalledWith("planshelf-watch-every", "300", expect.anything());

    await setWatchEvery(every("30"));
    expect(jar.delete).toHaveBeenCalledWith("planshelf-watch-every");
  });
});
