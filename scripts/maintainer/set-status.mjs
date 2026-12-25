/**
 * @file Moves an issue to a status on the Planshelf GitHub project, adding it to the project
 * first when it is not there yet.
 *
 * Every session moves the issue it works on through the same statuses (see AGENTS.md), and this
 * script is the one way to do it, so the project, field and option lookups are never retyped by
 * hand. It calls the `gh` CLI, which must be signed in as the project owner's personal account;
 * the script checks that before changing anything.
 *
 * ```sh
 * bun run status 12 in-progress
 * bun run status 12 in-review
 * ```
 */

import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

/** Account that owns the project and the repository. */
export const PROJECT_OWNER = "sleepinzombie";
/** The project's number on the owner's account. */
export const PROJECT_NUMBER = "2";
/** Repository whose issues the project tracks. */
export const REPOSITORY = "sleepinzombie/planshelf";

/**
 * The statuses a session may set, keyed by the argument used on the command line. The values
 * are the option names of the project's Status field.
 */
export const STATUSES = Object.freeze({
  todo: "Todo",
  "in-progress": "In Progress",
  "in-review": "In Review",
  done: "Done",
});

const usage = `Usage: bun run status <issue-number> <${Object.keys(STATUSES).join("|")}>`;

/**
 * Reads and validates the command-line arguments.
 * @param {string[]} args - The arguments after the script name.
 * @returns {{ issue: number, status: string }} The issue number and the Status option name.
 * @throws {Error} When an argument is missing or invalid; the message includes the usage line.
 * @example
 * parseArgs(["12", "in-review"]); // { issue: 12, status: "In Review" }
 */
export const parseArgs = (args) => {
  const [rawIssue, rawStatus] = args;
  const issue = Number(rawIssue?.replace(/^#/, ""));
  if (!Number.isInteger(issue) || issue <= 0) {
    throw new Error(`Expected an issue number, got ${JSON.stringify(rawIssue)}.\n${usage}`);
  }
  const status = Object.hasOwn(STATUSES, rawStatus ?? "")
    ? STATUSES[/** @type {keyof typeof STATUSES} */ (rawStatus)]
    : undefined;
  if (!status) {
    throw new Error(`Expected a status, got ${JSON.stringify(rawStatus)}.\n${usage}`);
  }
  return { issue, status };
};

/**
 * Runs the `gh` CLI without a shell and returns its standard output.
 * @param {string[]} args - Arguments passed to `gh`.
 * @returns {string} The command's standard output.
 */
const gh = (args) => execFileSync("gh", args, { encoding: "utf8" });

/**
 * The parts of `gh project` JSON output this script reads.
 * @typedef {{ id: string }} ProjectNode
 * @typedef {{ id: string, name: string }} StatusOption
 * @typedef {{ id: string, name: string, options?: StatusOption[] }} ProjectField
 * @typedef {{ fields: ProjectField[] }} FieldList
 */

/**
 * Runs the `gh` CLI and parses its standard output as JSON.
 * @template T
 * @param {string[]} args - Arguments passed to `gh`, which must ask for JSON output.
 * @returns {T} The parsed output, typed by the caller.
 */
const ghJson = (args) => JSON.parse(gh(args));

/**
 * Moves one issue to one status, adding it to the project first if needed.
 * @param {string[]} [args] - Command-line arguments. Defaults to the process's own.
 * @returns {number} 0 on success, 1 on any error, after printing what went wrong.
 * @example
 * process.exitCode = run(["12", "in-progress"]);
 */
export const run = (args = process.argv.slice(2)) => {
  try {
    const { issue, status } = parseArgs(args);

    const login = gh(["api", "user", "-q", ".login"]).trim();
    if (login !== PROJECT_OWNER) {
      throw new Error(`gh is signed in as ${login}; run it as ${PROJECT_OWNER}.`);
    }

    const ownerArgs = ["--owner", PROJECT_OWNER, "--format", "json"];
    /** @type {ProjectNode} */
    const project = ghJson(["project", "view", PROJECT_NUMBER, ...ownerArgs]);
    /** @type {FieldList} */
    const fieldList = ghJson(["project", "field-list", PROJECT_NUMBER, ...ownerArgs]);
    const field = fieldList.fields.find((candidate) => candidate.name === "Status");
    const option = field?.options?.find((candidate) => candidate.name === status);
    if (!field || !option) {
      throw new Error(`The project has no "${status}" status.`);
    }

    // Adding an item that is already on the project returns the existing item, so this also
    // looks up the item for issues added earlier.
    const url = `https://github.com/${REPOSITORY}/issues/${issue}`;
    /** @type {ProjectNode} */
    const item = ghJson(["project", "item-add", PROJECT_NUMBER, "--url", url, ...ownerArgs]);
    gh([
      "project",
      "item-edit",
      "--id",
      item.id,
      "--project-id",
      project.id,
      "--field-id",
      field.id,
      "--single-select-option-id",
      option.id,
    ]);

    console.log(`#${issue} is now "${status}".`);
    return 0;
  } catch (error) {
    console.error(`set-status: ${error instanceof Error ? error.message : String(error)}`);
    return 1;
  }
};

// Run only when executed directly, not when imported by the tests.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = run();
}
