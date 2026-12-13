/**
 * @file A lenient reader for the flat `key: value` block at the top of a Markdown file.
 *
 * It is not a YAML parser. It reads one line at a time and keeps every value as text, so a
 * value that real YAML would refuse still comes through: an unquoted `: ` inside a title, a
 * `[a, b]` list, a quote that is never closed. A file that breaks a stricter parser is shown
 * with what could be read from it instead of being dropped.
 */

/** The fields of a front matter block, by name. A value is always text, never a list or a date. */
export type FrontMatter = Record<string, string>;

// A comment starts at a "#" that follows white space, so a value such as "C# rewrite" keeps its
// "#" and a value such as "draft  # still thinking" loses everything from the "#" on.
const FIELD = /^([A-Za-z_][\w-]*):\s*(.*?)(?:\s+#.*)?\s*$/;

// The characters that end a line, so a file saved with any of them splits the same way.
const LINE_BREAK = /\r\n|[\n\r\v\f\x1c-\x1e\x85\u2028\u2029]/;

/**
 * Reads the front matter at the top of a file.
 *
 * The block has to open on the very first line with `---` and close with a line that starts
 * with `---`. A file with no block, or one that never closes, has no fields. A line that is not
 * `key: value` is skipped, and a key that appears twice keeps its last value.
 * @param text - The whole file.
 * @returns The fields, without the quotes around a value. Empty when there is no block.
 * @example
 * parseFrontMatter("---\ntitle: Plan: phase one\nstatus: draft\n---\n# Body");
 * // { title: "Plan: phase one", status: "draft" }
 */
export const parseFrontMatter = (text: string): FrontMatter => {
  if (!text.startsWith("---\n")) {
    return {};
  }
  const end = text.indexOf("\n---", 4);
  if (end === -1) {
    return {};
  }
  const fields: FrontMatter = {};
  for (const line of text.slice(4, end).split(LINE_BREAK)) {
    const match = FIELD.exec(line);
    if (match?.[1] !== undefined && match[2] !== undefined) {
      fields[match[1]] = match[2].trim().replace(/^['"]+|['"]+$/g, "");
    }
  }
  return fields;
};

/**
 * Reads a value written as a flow list, such as `[a, b]`. A value with no brackets is read as a
 * list of one, so `repos: owner/name` works as well as `repos: [owner/name]`.
 * @param value - The text of a field.
 * @returns The items, trimmed and without quotes. Empty for an empty value or `[]`.
 * @example
 * parseFlowList("[owner/one, 'owner/two']"); // ["owner/one", "owner/two"]
 * parseFlowList(""); // []
 */
export const parseFlowList = (value: string): string[] => {
  const inner = value.trim().replace(/^\[/, "").replace(/\]$/, "");
  return inner
    .split(",")
    .map((item) => item.trim().replace(/^['"]+|['"]+$/g, ""))
    .filter((item) => item !== "");
};

/**
 * Removes the front matter from the top of a file, leaving the text to show.
 *
 * The block ends where {@link parseFrontMatter} says it does, and the rest of the line that
 * closes it is dropped too. A file with no block is returned as it is.
 * @param text - The whole file.
 * @returns The text after the front matter.
 * @example
 * stripFrontMatter("---\ntitle: Example\n---\n# Body"); // "# Body"
 */
export const stripFrontMatter = (text: string): string => {
  if (!text.startsWith("---\n")) {
    return text;
  }
  const end = text.indexOf("\n---", 4);
  if (end === -1) {
    return text;
  }
  const lineEnd = text.indexOf("\n", end + 4);
  return lineEnd === -1 ? "" : text.slice(lineEnd + 1);
};
