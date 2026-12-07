/**
 * @file The constants every call to the GitHub API shares: where it lives, which version of it
 * Planshelf speaks, and how requests identify themselves.
 */

/** The base URL of the GitHub REST API. */
export const API_BASE = "https://api.github.com";

/** The REST API version sent with every request, so GitHub's later changes do not alter replies. */
export const API_VERSION = "2026-03-10";

/** GitHub refuses API requests that carry no `User-Agent`. */
export const USER_AGENT = "Planshelf";
