/**
 * @file The public home page's route. It is never visited by this address: the request gate shows
 * it at `/` to someone who is not signed in, and redirects a request for `/welcome` there.
 */

import { SitePage } from "@/features/site/site-page";

/**
 * Renders the page.
 * @returns The public home page.
 */
const Welcome = () => <SitePage />;

export default Welcome;
