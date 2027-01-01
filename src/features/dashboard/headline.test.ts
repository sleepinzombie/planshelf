/**
 * @file Tests for the wording of the dashboard's headline at each kind of count.
 */

import { describe, expect, it } from "vitest";

import { headline } from "./headline";

describe("headline", () => {
  it("counts plans and things needing attention, in the singular for one", () => {
    expect(headline(4, 2)).toEqual({
      plans: "4 plans in flight.",
      attention: "2 things need you.",
    });
    expect(headline(1, 1)).toEqual({ plans: "1 plan in flight.", attention: "1 thing needs you." });
  });

  it("says so in words when there are none", () => {
    expect(headline(0, 0)).toEqual({
      plans: "No plans in flight.",
      attention: "Nothing needs you.",
    });
  });
});
