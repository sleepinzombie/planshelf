/**
 * @file The address of a GitHub user's profile picture. GitHub serves it from a fixed host by numeric
 * user ID, so it can be built from the session's ID without storing anything extra. That host is
 * the only one the Content Security Policy allows images from besides the app itself.
 */

/** The host GitHub serves profile pictures from. */
export const AVATAR_HOST = "https://avatars.githubusercontent.com";

/** The picture's side in pixels, twice the largest size it is drawn at so it stays sharp on dense screens. */
const AVATAR_SIZE = 80;

/**
 * Builds the address of a user's profile picture.
 * @param userId - The numeric GitHub user ID.
 * @returns The address of a square picture.
 * @example
 * avatarUrl(583231); // "https://avatars.githubusercontent.com/u/583231?s=80"
 */
export const avatarUrl = (userId: number): string => `${AVATAR_HOST}/u/${userId}?s=${AVATAR_SIZE}`;
