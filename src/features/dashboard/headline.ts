/**
 * @file The wording of the dashboard's headline: how many plans are in flight, and how many things need
 * someone's attention.
 */

/**
 * Words the two lines of the headline.
 * @param active - How many plans are active.
 * @param attention - How many things need attention.
 * @returns The line about plans and the line about attention.
 * @example
 * headline(4, 1); // { plans: "4 plans in flight.", attention: "1 thing needs you." }
 */
export const headline = (
  active: number,
  attention: number,
): Record<"plans" | "attention", string> => ({
  plans:
    active === 0
      ? "No plans in flight."
      : `${active} ${active === 1 ? "plan" : "plans"} in flight.`,
  attention:
    attention === 0
      ? "Nothing needs you."
      : `${attention} ${attention === 1 ? "thing needs" : "things need"} you.`,
});
