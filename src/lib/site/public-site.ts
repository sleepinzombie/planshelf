/**
 * @file Whether this deployment shows its public home page to people who are not signed in. It is
 * off unless the deployment asks for it, so a self-hosted copy does not start advertising Planshelf
 * at its own address after an update.
 */

/**
 * Reads the switch.
 * @param env - The environment to read. Defaults to `process.env`.
 * @returns Whether `PUBLIC_SITE` is `on`. Unset or any other value means off.
 * @example
 * isPublicSiteOn({ PUBLIC_SITE: "on" }); // true
 */
export const isPublicSiteOn = (env: Record<string, string | undefined> = process.env): boolean =>
  env.PUBLIC_SITE?.trim() === "on";
