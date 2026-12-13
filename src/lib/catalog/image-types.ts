/**
 * @file The kinds of image the app serves, and which type each is sent as.
 */

/**
 * The kinds of file the images route serves, by extension, with the type each one is sent as.
 * The type comes from this list and never from the file, so a file cannot choose how a browser
 * treats it. Only pictures are here: nothing that is a page, a script or a style.
 */
export const IMAGE_TYPES: Readonly<Record<string, string>> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  avif: "image/avif",
  svg: "image/svg+xml",
};

/**
 * Tells what type of image a path is, from its extension.
 * @param path - A file's path.
 * @returns The type it is served as, or null when it is not an image the app serves.
 * @example
 * imageTypeOf("assets/Banner.SVG"); // "image/svg+xml"
 * imageTypeOf("notes.html"); // null
 */
export const imageTypeOf = (path: string): string | null => {
  const dot = path.lastIndexOf(".");
  const extension = dot === -1 ? "" : path.slice(dot + 1).toLowerCase();
  return Object.hasOwn(IMAGE_TYPES, extension) ? (IMAGE_TYPES[extension] ?? null) : null;
};
