/**
 * @file The root layout of the public home page. It always uses the light scheme, whatever the
 * system or a stored choice says: the page draws its own dark ground, and the app's components on
 * its light panels have to stay light.
 */

import { RootDocument } from "@/app/root-document";
import "@/features/site/site.css";

export { metadata } from "@/app/root-document";

// Rendered on request like every route, so the scripts on the page carry the response's nonce.
export const dynamic = "force-dynamic";

/**
 * Wraps the page in the document.
 * @param props - Layout props from Next.js.
 * @param props.children - The page.
 * @returns The document with the page in it.
 */
const SiteLayout = ({ children }: LayoutProps<"/">) => (
  <RootDocument theme="light">{children}</RootDocument>
);

export default SiteLayout;
