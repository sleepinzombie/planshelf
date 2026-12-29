/**
 * @file The dashboard's panel of what needs attention: the first few problems, and a link to the
 * page that groups them all.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import { SECTION_TITLE } from "@/components/ui/styles";

/** How many of the things that need attention the panel lists. The drift page lists them all. */
const ATTENTION_SHOWN = 6;

/**
 * Renders the panel.
 * @param props - The component's props.
 * @param props.items - One message per problem. Empty when everything is in order.
 * @returns The panel.
 * @example
 * <AttentionPanel items={attentionItems(catalog)} />
 */
export const AttentionPanel = ({ items }: { items: readonly string[] }): ReactElement => (
  <section aria-labelledby="attention" className="flex flex-col gap-3">
    <h2 id="attention" className={SECTION_TITLE}>
      Needs attention
    </h2>
    {items.length === 0 ? (
      <p className="text-sm text-muted">
        Every entry has a known status, and INDEX.md agrees with the files.
      </p>
    ) : (
      <div className="flex flex-col gap-3 rounded-xl bg-warn/8 p-4 text-sm">
        <ul className="flex flex-col gap-3">
          {items.slice(0, ATTENTION_SHOWN).map((message) => (
            <li key={message} className="min-w-0 break-words">
              {message}
            </li>
          ))}
        </ul>
        {items.length > ATTENTION_SHOWN && (
          <p className="text-muted">and {items.length - ATTENTION_SHOWN} more.</p>
        )}
        <Link prefetch={false} href="/drift" className="font-medium text-accent hover:underline">
          See them grouped, with how to fix each
        </Link>
      </div>
    )}
  </section>
);
