/**
 * @file `GET /api/files/<path>`: serves an image of the repository to the signed-in user.
 *
 * The request gate refuses anyone without a session with a 401 before this runs, and the image is
 * read with the user's own token, so GitHub checks their access. The path is checked for shape and
 * compared with the files the repository lists, and only pictures are served, with the type taken
 * from the extension. Every image carries a policy that stops anything inside it from running,
 * which matters for an SVG opened on its own.
 */

import { STATUS_FOR } from "@/lib/github/http-status";
import { loadImage } from "@/lib/catalog/image";
import { parseFilePath } from "@/lib/navigation/paths";
import { MEDIA_POLICY } from "@/lib/security/csp";

export const dynamic = "force-dynamic";

const HEADERS = {
  "Cache-Control": "private, no-store",
  "Content-Security-Policy": MEDIA_POLICY,
  "X-Content-Type-Options": "nosniff",
};

/**
 * A short plain-text answer.
 * @param status - HTTP status.
 * @param message - What to say. Never anything from the repository.
 * @returns The response.
 */
const refusal = (status: number, message: string): Response =>
  new Response(message, {
    status,
    headers: { ...HEADERS, "Content-Type": "text/plain; charset=utf-8" },
  });

/**
 * Serves an image.
 * @param _request - The incoming request, which is not needed.
 * @param context - Route context from Next.js.
 * @param context.params - The parts of the path after `/api/files/`.
 * @returns The image, or a short refusal.
 */
export const GET = async (
  _request: Request,
  { params }: RouteContext<"/api/files/[...path]">,
): Promise<Response> => {
  const path = parseFilePath((await params).path);
  if (path === null) {
    return refusal(404, "Not found.");
  }
  const result = await loadImage(path);
  if (result.status === "not-found") {
    return refusal(404, "Not found.");
  }
  if (result.status === "error") {
    const status = STATUS_FOR[result.kind];
    return refusal(status, "The image could not be read.");
  }
  // The bytes are copied into a buffer of their own, which is what a response body takes.
  return new Response(new Uint8Array(result.bytes), {
    headers: {
      ...HEADERS,
      "Content-Type": result.type,
      "Content-Length": String(result.bytes.byteLength),
    },
  });
};
