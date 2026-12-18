/**
 * @file Stands in for `next/navigation` when the command palette is bundled for the screenshot page,
 * where there is no running app for the real hooks to find. The palette only asks the router to go
 * to a page, which the screenshot never does.
 */

/**
 * A router that goes nowhere.
 * @returns The router.
 */
export const useRouter = (): { push: () => void } => ({
  /**
   * Does nothing.
   * @returns Nothing.
   */
  push: () => undefined,
});

/**
 * The address of the page.
 * @returns The path.
 */
export const usePathname = (): string => "/";

/**
 * The query of the page.
 * @returns An empty query.
 */
export const useSearchParams = (): URLSearchParams => new URLSearchParams();
