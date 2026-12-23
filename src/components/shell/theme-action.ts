/**
 * @file The server action behind the colour scheme choice, for when the page has no script. It runs on
 * the server when a choice's form is posted, stores the choice in the cookie and the page is rendered
 * again with it. With a script, the browser applies the choice itself and never sends this. Next.js
 * checks the request's origin against the host for every action, and the request gate has already
 * checked the session. The action checks the session again, like every page and route handler.
 */

"use server";

import { cookies } from "next/headers";

import { getAuthConfig } from "@/lib/auth/config";
import { requireUser } from "@/lib/auth/viewer";
import { THEME_COOKIE, parseChoice, themeCookieOptions } from "@/lib/preferences/theme";

/**
 * Stores the choice from the form. A value that is not light, dark or system changes nothing, and
 * the system's scheme removes the cookie, since that is what no cookie means.
 * @param form - The submitted form, with the choice in its `theme` field.
 * @returns Nothing. The page is rendered again with the new choice.
 */
export const chooseTheme = async (form: FormData): Promise<void> => {
  await requireUser();
  const choice = parseChoice(form.get("theme"));
  if (choice === null) {
    return;
  }
  const jar = await cookies();
  if (choice === "system") {
    jar.delete(THEME_COOKIE);
  } else {
    const secure = getAuthConfig().appOrigin.startsWith("https://");
    jar.set(THEME_COOKIE, choice, themeCookieOptions(secure));
  }
};
