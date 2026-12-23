/**
 * @file Tests that keep every way of writing to the repository going through a server action. Next.js
 * accepts a server action only by POST and compares the request's origin with the host, and the session
 * cookie is `SameSite=Lax`, so a cross-site page cannot make the browser save anything. A route
 * handler would have none of that for free. These tests read the source and fail when a new caller of
 * the writer appears anywhere else, or a caller of the editor's work is not a server action that checks
 * the session itself.
 */

import { globSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

/**
 * Lists the source files that are not tests.
 * @returns Their paths from the repository root.
 */
const sources = (): string[] =>
  globSync("src/**/*.{ts,tsx}").filter(
    (path) => !/\.test\.tsx?$/.test(path) && !path.startsWith("src/test/"),
  );

/**
 * Reads a file.
 * @param path - Its path from the repository root.
 * @returns Its text.
 */
const read = (path: string): string => readFileSync(path, "utf8");

/**
 * Tells whether a file starts with a server action's `"use server"` directive, after its opening comment.
 * @param text - The file's text.
 * @returns Whether it does.
 */
const isServerAction = (text: string): boolean =>
  /^(?:\/\*\*[\s\S]*?\*\/\s*)?"use server";/.test(text);

/** The only files that may make a commit. Each is called only from a server action. */
const WORK = ["src/features/editor/perform-create.ts", "src/features/editor/perform-edit.ts"];
/** The files that define the writer. */
const DEFINITIONS = ["src/lib/github/repository.ts", "src/lib/github/write/commit.ts"];

describe("who can write to the repository", () => {
  it("lets only the editor's two pieces of work call the writer", () => {
    const callers = sources().filter(
      (path) =>
        !DEFINITIONS.includes(path) &&
        /\bgetWriter\b|from "@\/lib\/github\/write\/commit"/.test(read(path)),
    );
    expect(callers.sort()).toEqual([...WORK].sort());
  });

  it("calls that work only from server actions", () => {
    const callers = sources().filter(
      (path) => !WORK.includes(path) && /from "\.\/perform-(edit|create)"/.test(read(path)),
    );
    expect(callers.length).toBeGreaterThan(0);
    for (const path of callers) {
      expect(isServerAction(read(path)), path).toBe(true);
    }
  });

  it("has a server action check the session before anything else, in every file that is one", () => {
    const actions = sources().filter(
      (path) => path.startsWith("src/features/editor/") && isServerAction(read(path)),
    );
    expect(actions.map((path) => path.split("/").pop()).sort()).toEqual([
      "create-action.ts",
      "edit-action.ts",
      "preview-action.tsx",
    ]);
    for (const path of actions) {
      const text = read(path);
      const firstCall = text.indexOf("await requireUser()");
      expect(firstCall, path).toBeGreaterThan(-1);
      // Nothing is read from the request before the session has been checked.
      expect(text.slice(0, firstCall), path).not.toMatch(/parse\w*Form\(|form\.get\(/);
    }
  });

  it("lets no route handler reach the writer or the editor", () => {
    const handlers = sources().filter((path) => /\/route\.tsx?$/.test(path));
    expect(handlers.length).toBeGreaterThan(0);
    for (const path of handlers) {
      expect(read(path), path).not.toMatch(/github\/write|features\/editor|getWriter/);
    }
  });

  it("makes no server action file export anything but async functions it was written for", () => {
    for (const path of sources().filter((file) => isServerAction(read(file)))) {
      expect(read(path), path).not.toMatch(/export (?:const [A-Z_]+ =|default)/);
    }
  });
});
