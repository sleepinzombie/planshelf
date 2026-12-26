/**
 * @file Loaded into the server under test with `node --import`, before the app. It replaces `fetch`
 * so that every call to GitHub is answered by the fake, and nothing in the app has to know. Only the
 * end-to-end tests start the server with it: nothing in the app imports it.
 */

import { apiResponse, tokenResponse } from "./api.mjs";

const realFetch = globalThis.fetch;

/**
 * Answers calls to GitHub from the fake and passes every other call on.
 * @param {string | URL | Request} input - The address or the request.
 * @param {RequestInit} [init] - The request options.
 * @returns {Promise<Response>} The answer.
 */
globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input);
  if (url.hostname === "api.github.com") {
    const headers = new Headers(init?.headers);
    return apiResponse(url, init?.method ?? "GET", headers, init?.body?.toString());
  }
  if (url.hostname !== "github.com") {
    return realFetch(input, init);
  }
  return url.pathname === "/login/oauth/access_token"
    ? tokenResponse()
    : new Response("The fake does not answer this.", { status: 501 });
};
