/**
 * @file Every address that no other route answers. With several root layouts Next.js builds its own
 * "not found" page once, ahead of time, so that page's scripts would carry no nonce and the Content
 * Security Policy would block them. This route renders on request instead. It sits outside the
 * app's loading states, because a page that has started to stream can no longer answer 404.
 */

import { notFound } from "next/navigation";

/**
 * Answers that there is nothing here, so it always shows the "not found" page.
 */
const Missing = (): never => notFound();

export default Missing;
