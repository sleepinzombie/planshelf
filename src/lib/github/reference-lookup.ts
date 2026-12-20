/**
 * @file Decides, for one request, whether the details of pull requests and issues are looked up, and
 * if so gives the page a function that does it. The viewer has to have turned the lookup on in the
 * Settings page, and the lookup uses the viewer's own token, so GitHub decides what is shown. The
 * token stays inside the function and never reaches a prop or a response.
 */

import "server-only";

import { cookies } from "next/headers";

import { requireAccessToken } from "@/lib/auth/viewer";
import { LOOKUP_COOKIE, isLookupOn } from "@/lib/preferences/lookup";
import type { Reference } from "@/lib/markdown/references";

import { fetchReferenceDetails, type ReferenceDetail } from "./reference-details";

/** Asks GitHub about some references and answers with what it could read, by `owner/name#number`. */
export type ReferenceLookup = (
  references: readonly Reference[],
) => Promise<ReadonlyMap<string, ReferenceDetail>>;

/**
 * Gives the lookup for this request.
 * @returns The lookup, or undefined when the viewer has not turned it on, in which case a page shows
 * exactly what it shows without the feature and nothing is asked of GitHub.
 * @example
 * const lookup = await referenceLookup();
 */
export const referenceLookup = async (): Promise<ReferenceLookup | undefined> => {
  const jar = await cookies();
  if (!isLookupOn(jar.get(LOOKUP_COOKIE)?.value)) {
    return undefined;
  }
  const token = await requireAccessToken();
  return (references) => fetchReferenceDetails(references, token);
};
