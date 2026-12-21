/**
 * @file Reads the settings the write path needs: who the commits are by and which time zone the
 * dates follow. They come only from the environment. A missing or malformed value throws an error
 * that names the variable but never repeats its value, and the write path refuses to run, so a
 * commit is never made under a default identity.
 */

import "server-only";

import { isValidTimeZone } from "@/lib/authoring/dates";

/** Who a commit is by. */
export type CommitAuthor = {
  /** The name shown on the commit. */
  name: string;
  /** The email address on the commit. */
  email: string;
};

/** What the write path needs besides the repository. */
export type WriteConfig = {
  /** The author and committer of every commit. */
  author: CommitAuthor;
  /** The IANA time zone that decides today's date. */
  timeZone: string;
};

/** Environment variables by name, as in `process.env`. */
type Env = Record<string, string | undefined>;

// A name cannot hold angle brackets or control characters, which would break the commit's header.
const NAME = /^[^<>\u0000-\u001f\u007f]{1,100}$/;
const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

/**
 * Reads and checks the settings of the write path.
 * @param env - Environment to read. Defaults to `process.env`.
 * @returns The checked settings.
 * @throws {Error} Naming the variable that is missing or not valid.
 * @example
 * getWriteConfig({
 *   PLANS_COMMIT_NAME: "Example Person",
 *   PLANS_COMMIT_EMAIL: "person@example.com",
 *   PLANS_TIMEZONE: "Europe/Paris",
 * });
 */
export const getWriteConfig = (env: Env = process.env): WriteConfig => {
  const name = env.PLANS_COMMIT_NAME?.trim();
  const email = env.PLANS_COMMIT_EMAIL?.trim();
  const timeZone = env.PLANS_TIMEZONE?.trim();
  if (!name) {
    throw new Error("PLANS_COMMIT_NAME is not set.");
  }
  if (!email) {
    throw new Error("PLANS_COMMIT_EMAIL is not set.");
  }
  if (!timeZone) {
    throw new Error("PLANS_TIMEZONE is not set.");
  }
  if (!NAME.test(name)) {
    throw new Error("PLANS_COMMIT_NAME is not a valid commit author name.");
  }
  if (email.length > 254 || !EMAIL.test(email)) {
    throw new Error("PLANS_COMMIT_EMAIL is not a valid email address.");
  }
  if (!isValidTimeZone(timeZone)) {
    throw new Error("PLANS_TIMEZONE is not a time zone the server knows.");
  }
  return { author: { name, email }, timeZone };
};
