/**
 * @file Marks a link as busy from the press until the page it leads to is there. It draws nothing: the
 * list fades itself when anything on the page is busy.
 */

"use client";

import { useLinkStatus } from "next/link";
import type { ReactElement } from "react";

/**
 * Renders the mark. It has to be inside the link.
 * @returns A hidden element that is busy while the link is being followed.
 * @example
 * <Link href="/entries?status=active">Active <PendingMark /></Link>
 */
export const PendingMark = (): ReactElement => <span hidden aria-busy={useLinkStatus().pending} />;
