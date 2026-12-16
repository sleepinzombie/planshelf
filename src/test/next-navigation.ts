/**
 * @file A stand-in for `next/navigation`, which only works inside a running app. A test that
 * renders a component reading the address or the router mocks the module with
 * {@link navigationMock}, and sets {@link current} to choose the page it pretends to be on:
 *
 * ```ts
 * vi.mock("next/navigation", async (importOriginal) =>
 *   (await import("@/test/next-navigation")).navigationMock(
 *     await importOriginal<typeof import("next/navigation")>(),
 *   ),
 * );
 * ```
 */

/** The page the tests pretend to be on, for the components that read the address. */
export const current = { path: null as string | null };

/**
 * Builds the replacement for `next/navigation`: the real module, with the address read from
 * {@link current} and a router that goes nowhere.
 * @param original - The real module.
 * @returns The module to mock it with.
 */
export const navigationMock = (original: typeof import("next/navigation")) => ({
  ...original,
  /**
   * The address of the page the test is on.
   * @returns The path, or null when none is set, as outside a running app.
   */
  usePathname: () => current.path,
  /**
   * A router that goes nowhere.
   * @returns The router.
   */
  useRouter: () => ({
    /**
     * Does nothing.
     * @returns Nothing.
     */
    push: () => undefined,
    /**
     * Does nothing.
     * @returns Nothing.
     */
    back: () => undefined,
    /**
     * Does nothing.
     * @returns Nothing.
     */
    forward: () => undefined,
  }),
});
