/**
 * @file Reads the app's own version and changelog from the files the running build was made from,
 * so both always describe that build. `next.config.ts` ships them with the server, because a
 * deployment holds only the files its routes are traced to use.
 */

import "server-only";

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cache } from "react";

import { parseChangelog, type Release } from "./changelog";

/**
 * Reads the version in `package.json`.
 * @returns The version, such as `1.2.3`.
 */
export const appVersion = cache((): string => {
  const file = readFileSync(join(process.cwd(), "package.json"), "utf8");
  return (JSON.parse(file) as { version: string }).version;
});

/**
 * Reads the changelog.
 * @returns The releases, newest first.
 */
export const loadChangelog = (): Release[] =>
  parseChangelog(readFileSync(join(process.cwd(), "CHANGELOG.md"), "utf8"));
