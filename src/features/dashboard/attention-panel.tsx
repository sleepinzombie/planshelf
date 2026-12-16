/**
 * @file The dashboard's panel of what needs attention: the first few problems, and a link to the
 * page that groups them all.
 */

import Link from "next/link";
import type { ReactElement } from "react";

import { CARD } from "@/components/ui/styles";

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
    <h2 id="attention" className="text-lg font-semibold tracking-tight">
      Needs attention
    </h2>
    <div className={`${CARD} flex flex-col gap-3`}>
      {items.length === 0 ? (
        <p className="text-sm text-muted">
          Every entry has a known status, and INDEX.md agrees with the files.
        </p>
      ) : (
        <>
          <ul className="flex flex-col divide-y divide-line text-sm">
            {items.slice(0, ATTENTION_SHOWN).map((message) => (
              <li key={message} className="flex gap-2.5 py-2.5 first:pt-0">
                <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-warn" />
                <span className="min-w-0 break-words">{message}</span>
              </li>
            ))}
          </ul>
          {items.length > ATTENTION_SHOWN && (
            <p className="text-sm text-muted">and {items.length - ATTENTION_SHOWN} more.</p>
          )}
          <Link
            prefetch={false}
            href="/drift"
            className="text-sm font-medium text-accent hover:underline"
          >
            See them grouped, with how to fix each
          </Link>
        </>
      )}
    </div>
  </section>
);
