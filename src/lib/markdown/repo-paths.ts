/**
 * @file Works out which file of the repository a relative link or image address means.
 *
 * An address in a Markdown file is untrusted, so nothing here builds a path from it that could
 * leave the repository or stand for more than it says. Each part is decoded on its own and must be
 * one plain name afterwards, so an encoded slash cannot add a level and an encoded `..` cannot
 * remove one.
 */

/** An address split into the path to a file and the part after `#`. */
export type Target = {
  /** The path part, with no query and no fragment. May be empty. */
  path: string;
  /** What follows the `#`, still encoded, or an empty text. */
  fragment: string;
};

/**
 * Splits an address into its path and its fragment. A query is dropped: it means nothing to a
 * file in a repository.
 * @param address - A link or image address.
 * @returns The path and the fragment.
 * @example
 * splitTarget("./a.md?x=1#top"); // { path: "./a.md", fragment: "top" }
 */
export const splitTarget = (address: string): Target => {
  const hash = address.indexOf("#");
  const beforeHash = hash === -1 ? address : address.slice(0, hash);
  const query = beforeHash.indexOf("?");
  return {
    path: query === -1 ? beforeHash : beforeHash.slice(0, query),
    fragment: hash === -1 ? "" : address.slice(hash + 1),
  };
};

/**
 * Decodes one part of a path and checks that it is a plain name.
 * @param part - One part, as written in the address.
 * @returns The decoded name, or null when it cannot be decoded or is not one plain name.
 */
const decodePart = (part: string): string | null => {
  let decoded: string;
  try {
    decoded = decodeURIComponent(part);
  } catch {
    return null;
  }
  return /[/\\\p{Cc}]/u.test(decoded) || decoded.length > 255 ? null : decoded;
};

/**
 * Resolves a relative address against the document it is written in, the way GitHub does: an
 * address that starts with `/` is from the repository's root, and any other is from the folder
 * the document is in.
 * @param documentPath - The path of the document, from the repository root.
 * @param address - The path part of a link or image address.
 * @returns The path of the file from the repository root, or null when the address is empty,
 * names a folder, leaves the repository, or has a part that is not one plain name.
 * @example
 * resolveRepoPath("plans/example/a.md", "../b/c.md"); // "plans/b/c.md"
 * resolveRepoPath("plans/example/a.md", "/README.md"); // "README.md"
 * resolveRepoPath("a.md", "../outside.md"); // null
 */
export const resolveRepoPath = (documentPath: string, address: string): string | null => {
  if (address === "" || address.endsWith("/") || address.startsWith("//")) {
    return null;
  }
  const fromRoot = address.startsWith("/");
  const stack = fromRoot ? [] : documentPath.split("/").slice(0, -1);
  for (const raw of (fromRoot ? address.slice(1) : address).split("/")) {
    if (raw === "" || raw === ".") {
      continue;
    }
    const part = decodePart(raw);
    if (part === null) {
      return null;
    }
    if (part === "." || part === "..") {
      // An encoded dot name is refused as well: no one writes `%2e%2e` for any good reason.
      if (raw !== part || part === ".") {
        return null;
      }
      if (stack.pop() === undefined) {
        return null;
      }
      continue;
    }
    stack.push(part);
  }
  return stack.length === 0 ? null : stack.join("/");
};
