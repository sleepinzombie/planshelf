/**
 * @file The server actions behind what happens on a new commit, and how often to check. Like the
 * other settings, they work with or without a script, and setting a cookie renders the current page
 * again, so the header takes up the choice at once. Next.js checks the request's origin against the
 * host, and each action checks the session again, like every page and route handler.
 */

"use server";

import { cookies } from "next/headers";

import { getAuthConfig } from "@/lib/auth/config";
import { requireUser } from "@/lib/auth/viewer";
import {
  DEFAULT_WATCH_EVERY,
  WATCH_COOKIE,
  WATCH_EVERY_COOKIE,
  parseWatchEvery,
  parseWatchMode,
  watchCookieOptions,
} from "@/lib/preferences/watch";

/**
 * Stores a choice in its cookie, or removes the cookie when the choice is what no cookie means.
 * @param name - The cookie.
 * @param value - The choice, or null to remove it.
 */
const store = async (name: string, value: string | null): Promise<void> => {
  const jar = await cookies();
  if (value === null) {
    jar.delete(name);
  } else {
    const secure = getAuthConfig().appOrigin.startsWith("https://");
    jar.set(name, value, watchCookieOptions(secure));
  }
};

/**
 * Stores what happens on a new commit. A value that is not one of the choices changes nothing.
 * @param form - The submitted form, with the choice in its `watch` field.
 * @returns Nothing. The page is rendered again with the choice.
 */
export const setWatch = async (form: FormData): Promise<void> => {
  await requireUser();
  const mode = parseWatchMode(form.get("watch"));
  if (mode !== null) {
    await store(WATCH_COOKIE, mode === "off" ? null : mode);
  }
};

/**
 * Stores how often to check. A value that is not one of the intervals changes nothing.
 * @param form - The submitted form, with the interval in its `every` field.
 * @returns Nothing. The page is rendered again with the interval.
 */
export const setWatchEvery = async (form: FormData): Promise<void> => {
  await requireUser();
  const every = parseWatchEvery(form.get("every"));
  if (every !== null) {
    await store(WATCH_EVERY_COOKIE, every === DEFAULT_WATCH_EVERY ? null : String(every));
  }
};
