/**
 * @file The server action behind the lookup switch. It runs on the server when the form is posted,
 * with or without a script. With one, Next.js sends the post in the background and updates the page
 * without a reload, because setting a cookie in an action re-renders the current page. Next.js checks
 * the request's origin against the host for every action, and the request gate has already checked the
 * session. The action checks the session again, like every page and route handler.
 */

"use server";

import { cookies } from "next/headers";

import { getAuthConfig } from "@/lib/auth/config";
import { requireUser } from "@/lib/auth/viewer";
import { LOOKUP_COOKIE, lookupCookieOptions, parseLookupChoice } from "@/lib/preferences/lookup";

/**
 * Stores the choice from the form. A value that is neither "on" nor "off" changes nothing.
 * @param form - The submitted form, with the new choice in its `lookup` field.
 * @returns Nothing. The page is rendered again with the new choice.
 */
export const setLookup = async (form: FormData): Promise<void> => {
  await requireUser();
  const choice = parseLookupChoice(form.get("lookup"));
  if (choice === null) {
    return;
  }
  const jar = await cookies();
  if (choice === "on") {
    const secure = getAuthConfig().appOrigin.startsWith("https://");
    jar.set(LOOKUP_COOKIE, "on", lookupCookieOptions(secure));
  } else {
    jar.delete(LOOKUP_COOKIE);
  }
};
