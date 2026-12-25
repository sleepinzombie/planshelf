/**
 * @file Tests for the version helpers, the bump script's choice of version and the release
 * check. The `git` calls are not exercised here; they are checked by running the scripts in the
 * repository.
 */

import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { chooseVersion } from "./bump.mjs";
import { checkVersion } from "./check-version.mjs";
import {
  compareVersions,
  latestVersion,
  nextVersion,
  parseVersion,
  readPackageVersion,
  suggestLevel,
  writePackageVersion,
} from "./version.mjs";

describe("parseVersion and compareVersions", () => {
  it.each(["1.2.3", "0.0.0", "10.20.30"])("accepts %s", (version) => {
    expect(parseVersion(version)).not.toBeNull();
  });

  it.each(["1.2", "v1.2.3", "01.2.3", "1.2.3-beta.1", "1.2.3+build", "1.2.x", ""])(
    "refuses %j",
    (version) => {
      expect(parseVersion(version)).toBeNull();
    },
  );

  it("compares numbers, not text", () => {
    expect(compareVersions("1.10.0", "1.9.0")).toBeGreaterThan(0);
    expect(compareVersions("2.0.0", "10.0.0")).toBeLessThan(0);
    expect(compareVersions("1.2.3", "1.2.3")).toBe(0);
    expect(() => compareVersions("1.2", "1.2.3")).toThrow(/Cannot compare/);
  });
});

describe("suggestLevel", () => {
  it.each([
    [["feat!: drop the old sign-in (#3)"], "major"],
    [["refactor(auth)!: rename the cookie"], "major"],
    [["fix: a bug (#4)", "feat: a thing (#5)\n\nBREAKING CHANGE: the cookie is renamed"], "major"],
    [["fix: a bug (#4)", "feat: a thing (#5)"], "minor"],
    [["feat(auth): a scoped feature"], "minor"],
    [["fix: a bug (#4)", "docs: a note (#6)"], "patch"],
    [["chore: set up Prettier (#7)"], "patch"],
    [[], "patch"],
  ])("reads %j as %s", (messages, level) => {
    expect(suggestLevel(messages)).toBe(level);
  });

  it("does not mistake the word feat or a mention of breaking changes for the real thing", () => {
    expect(suggestLevel(["fix: feat flags are ignored", "docs: explain breaking changes"])).toBe(
      "patch",
    );
  });
});

describe("nextVersion and latestVersion", () => {
  it.each([
    ["1.4.2", "major", "2.0.0"],
    ["1.4.2", "minor", "1.5.0"],
    ["1.4.2", "patch", "1.4.3"],
    ["0.9.9", "minor", "0.10.0"],
  ])("bumps %s by %s to %s", (version, level, expected) => {
    expect(nextVersion(version, level)).toBe(expected);
  });

  it("finds the highest release tag and ignores tags that are not versions", () => {
    expect(latestVersion(["v1.2.0", "v1.10.0", "v1.9.0", "nightly", "v2", "v1.0.0-rc.1"])).toBe(
      "1.10.0",
    );
    expect(latestVersion(["nightly"])).toBeNull();
    expect(latestVersion([])).toBeNull();
  });
});

describe("chooseVersion", () => {
  const state = {
    current: "1.0.0",
    latest: "1.0.0",
    messages: ["feat: a thing (#5)", "fix: a bug (#6)"],
  };

  it("suggests the bump from the commits when no argument is given", () => {
    expect(chooseVersion(undefined, state)).toEqual({
      version: "1.1.0",
      reason: "suggested by the commits since the last release: minor",
    });
  });

  it("lets a level or an exact version override the suggestion", () => {
    expect(chooseVersion("patch", state).version).toBe("1.0.1");
    expect(chooseVersion("major", state).version).toBe("2.0.0");
    expect(chooseVersion("1.3.0", state).version).toBe("1.3.0");
  });

  it("bumps from package.json when nothing has been released yet", () => {
    const first = { current: "0.1.0", latest: null, messages: [] };

    expect(chooseVersion(undefined, first).version).toBe("0.1.1");
    expect(chooseVersion("1.0.0", first).version).toBe("1.0.0");
  });

  it("refuses a version that is not higher than the latest release, and nonsense", () => {
    expect(() => chooseVersion("1.0.0", state)).toThrow(/not higher than the latest release/);
    expect(() => chooseVersion("0.9.0", state)).toThrow(/not higher/);
    expect(() => chooseVersion("bigger", state)).toThrow(/Usage: bun run bump/);
  });
});

describe("checkVersion", () => {
  it("accepts a new, higher version, and the first release", () => {
    expect(checkVersion("1.0.1", ["v1.0.0"])).toBeNull();
    expect(checkVersion("1.0.0", [])).toBeNull();
    expect(checkVersion("1.0.0", ["nightly"])).toBeNull();
  });

  it("refuses a version that is already released, with a way forward", () => {
    expect(checkVersion("1.0.0", ["v1.0.0"])).toMatch(/v1\.0\.0 is already released.*bun run bump/);
  });

  it("refuses a version below the latest release, and one that is not a version", () => {
    expect(checkVersion("1.0.5", ["v1.0.0", "v1.2.0"])).toMatch(/lower than the latest release/);
    expect(checkVersion("1.0", [])).toMatch(/not a major\.minor\.patch version/);
  });
});

describe("reading and writing package.json", () => {
  it("changes only the version and keeps the rest of the file as it was", () => {
    const path = join(mkdtempSync(join(tmpdir(), "version-")), "package.json");
    const text = '{\n  "name": "demo",\n  "version": "0.1.0",\n  "scripts": { "x": "y" }\n}\n';
    writeFileSync(path, text);

    writePackageVersion("1.0.0", path);

    expect(readPackageVersion(path)).toBe("1.0.0");
    expect(readFileSync(path, "utf8")).toBe(text.replace("0.1.0", "1.0.0"));
  });
});
