/**
 * @file The page the render pretends to be on, and its query, which the components that follow the
 * address read through the stand-ins for Next's navigation hooks in `render.shots.tsx`.
 */

/** The address and the query string, without the question mark, of the page being rendered. */
export const where = { path: "/", query: "" };
