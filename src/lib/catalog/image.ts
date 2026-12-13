/**
 * @file Loads one image of the repository for the route that serves them.
 *
 * Only files the repository's own listing contains can be served. The path that arrives from a
 * request is compared with those paths and goes no further, and the file is read through the
 * snapshot by the blob SHA of the match, so a request can never make the app read anything but a
 * file that is in the repository. The type an image is served as comes from its extension and never
 * from its content.
 */

import "server-only";

import { isGitHubError, type GitHubErrorKind } from "@/lib/github/reader/errors";
import { openSnapshot } from "@/lib/github/repository";

import { imageTypeOf } from "./image-types";

/** What loading an image came to. */
export type ImageResult =
  | { status: "ok"; bytes: Uint8Array; type: string }
  | { status: "not-found" }
  | { status: "error"; kind: GitHubErrorKind };

/**
 * Loads an image as the signed-in user.
 * @param path - A path that has already passed {@link parseFilePath}.
 * @returns The image and its type, `not-found` when the repository has no such image, or the kind
 * of failure GitHub reported.
 * @example
 * const result = await loadImage("assets/banner.svg");
 */
export const loadImage = async (path: string): Promise<ImageResult> => {
  const type = imageTypeOf(path);
  if (type === null) {
    return { status: "not-found" };
  }
  try {
    const snapshot = await openSnapshot();
    const file = snapshot.entries.find((candidate) => candidate.path === path);
    if (!file) {
      return { status: "not-found" };
    }
    return { status: "ok", bytes: await snapshot.readBytes(file), type };
  } catch (error) {
    if (isGitHubError(error)) {
      return { status: "error", kind: error.kind };
    }
    throw error;
  }
};
