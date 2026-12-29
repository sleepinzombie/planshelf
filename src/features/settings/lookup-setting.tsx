/**
 * @file The setting that shows the title and state of the pull requests and issues a document
 * mentions. The switch posts to a server action, so it works without a script, and it says what
 * turning it on does, because the app then asks GitHub about each reference with the viewer's own
 * token.
 */

import type { ReactElement } from "react";

import { CARD } from "@/components/ui/styles";
import { setLookup } from "./lookup-action";
import { LookupSwitch } from "./lookup-switch";

/**
 * Renders the card with the choice.
 * @param props - The component's props.
 * @param props.on - Whether the viewer has turned the lookup on.
 * @returns The card.
 * @example
 * <LookupSetting on={false} />
 */
export const LookupSetting = ({ on }: { on: boolean }): ReactElement => (
  <section aria-labelledby="lookup" className={`${CARD} flex flex-col gap-3`}>
    <div>
      <h3 id="lookup" className="text-base font-semibold">
        Pull requests and issues
      </h3>
      <p className="text-sm text-muted">
        When on, the list of mentioned pull requests and issues on a document asks GitHub about each
        one, with your own sign-in, so you only see what you may see there. Ones GitHub will not
        show you stay as they are. It is off until you turn it on.
      </p>
    </div>
    <LookupSwitch on={on} action={setLookup} />
  </section>
);
