/**
 * @file Tests for the colour scheme choice and `POST /theme`.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { THEME_COOKIE, forcedTheme, nextChoice, parseChoice } from "@/lib/theme";

import { POST as setTheme } from "./route";

const ORIGIN = "https://planshelf.example";

beforeEach(() => {
  vi.stubEnv("GITHUB_APP_CLIENT_ID", "made-up-client-id");
  vi.stubEnv("GITHUB_APP_CLIENT_SECRET", "made-up-client-secret");
  vi.stubEnv("SESSION_SECRET", "a-made-up-session-secret-that-is-long-enough");
  vi.stubEnv("ALLOWED_GITHUB_USER_IDS", "1001");
  vi.stubEnv("APP_ORIGIN", ORIGIN);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

/**
 * Sends a theme request.
 * @param fields - The form fields.
 * @param headers - Request headers, `Origin` by default.
 * @returns The response.
 */
const post = (
  fields: Record<string, string>,
  headers: Record<string, string> = { origin: ORIGIN },
) =>
  setTheme(
    new Request(`${ORIGIN}/theme`, {
      method: "POST",
      headers,
      body: new URLSearchParams(fields),
    }),
  );

describe("the theme choice", () => {
  it("accepts only light, dark and system", () => {
    expect(parseChoice("dark")).toBe("dark");
    expect(parseChoice("system")).toBe("system");
    expect(parseChoice("blue")).toBeNull();
    expect(parseChoice(null)).toBeNull();
  });

  it("forces a scheme only for a stored light or dark", () => {
    expect(forcedTheme("light")).toBe("light");
    expect(forcedTheme("dark")).toBe("dark");
    expect(forcedTheme("system")).toBeUndefined();
    expect(forcedTheme("<script>")).toBeUndefined();
    expect(forcedTheme(undefined)).toBeUndefined();
  });

  it("cycles from the system's scheme to light, dark and back", () => {
    expect(nextChoice(undefined)).toBe("light");
    expect(nextChoice("light")).toBe("dark");
    expect(nextChoice("dark")).toBe("system");
  });
});

describe("POST /theme", () => {
  it("stores the choice and goes back to the page, never to another site", async () => {
    const stored = await post({ theme: "dark", returnTo: "/entries?status=active" });
    const foreign = await post({ theme: "dark", returnTo: "//evil.example" });

    expect(stored.status).toBe(303);
    expect(stored.headers.get("location")).toBe(`${ORIGIN}/entries?status=active`);
    expect(stored.headers.get("set-cookie")).toContain(`${THEME_COOKIE}=dark`);
    expect(foreign.headers.get("location")).toBe(`${ORIGIN}/`);
  });

  it("clears the cookie for the system's scheme", async () => {
    const response = await post({ theme: "system", returnTo: "/" });

    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
  });

  it("refuses an unknown choice and a cross-site request", async () => {
    expect((await post({ theme: "blue" })).status).toBe(400);
    expect((await post({ theme: "dark" }, { origin: "https://evil.example" })).status).toBe(403);
  });
});
