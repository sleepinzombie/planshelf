/**
 * @file The random `state` value and the PKCE verifier and challenge for GitHub sign-in, and a
 * constant-time comparison for checking `state` on the way back.
 */

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Encodes bytes as unpadded base64url, the alphabet RFC 7636 uses for verifiers and challenges.
 * @param bytes - Bytes to encode.
 * @returns The base64url text.
 */
const base64Url = (bytes: Buffer): string => bytes.toString("base64url");

/**
 * Creates the random `state` value that ties a callback to the browser that started sign-in.
 * @returns 32 random bytes as base64url text.
 */
export const createState = (): string => base64Url(randomBytes(32));

/**
 * Creates a PKCE code verifier: 32 random bytes as base64url, which gives the 43 characters
 * RFC 7636 asks for at minimum.
 * @returns The code verifier.
 */
export const createCodeVerifier = (): string => base64Url(randomBytes(32));

/**
 * Derives the S256 code challenge sent to GitHub from a verifier.
 * @param verifier - The code verifier kept on the server side of the flow.
 * @returns The base64url SHA-256 hash of the verifier.
 * @example
 * // The example from RFC 7636, appendix B.
 * createCodeChallenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk");
 * // "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM"
 */
export const createCodeChallenge = (verifier: string): string =>
  base64Url(createHash("sha256").update(verifier, "ascii").digest());

/**
 * Hashes a value with SHA-256, giving a fixed-length digest to compare.
 * @param value - Text to hash.
 * @returns The 32-byte digest.
 */
const sha256 = (value: string): Buffer => createHash("sha256").update(value, "utf8").digest();

/**
 * Compares two `state` values in constant time. Both are hashed first so the comparison takes
 * the same time whatever their lengths, which `timingSafeEqual` alone does not allow.
 * @param expected - The value stored when sign-in started.
 * @param received - The value GitHub sent back, if any.
 * @returns Whether the two match.
 */
export const statesMatch = (expected: string, received: string | null | undefined): boolean => {
  if (!expected || !received) {
    return false;
  }
  return timingSafeEqual(sha256(expected), sha256(received));
};
