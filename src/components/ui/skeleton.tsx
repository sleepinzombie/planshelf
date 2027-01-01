/**
 * @file The grey shapes a loading state is built from. A page that is being read shows shapes about
 * the size of what will replace them, so nothing jumps when the content arrives. The shapes are
 * hidden from a screen reader, which hears one message from the wrapper instead.
 */

import type { ReactElement, ReactNode } from "react";

/** How a shape looks: a bar of text or a card. */
type Variant = "bar" | "card";

const VARIANTS: Record<Variant, string> = {
  bar: "rounded-md bg-raised",
  card: "rounded-2xl border border-line bg-card shadow-card",
};

/**
 * One grey shape that pulses.
 * @param props - The component's props.
 * @param props.className - Its size, such as `h-4 w-48`.
 * @param props.variant - A bar of text, or a card. Bars by default.
 * @returns The shape.
 * @example
 * <Skeleton className="h-8 w-64" />
 */
export const Skeleton = ({
  className,
  variant = "bar",
}: {
  className: string;
  variant?: Variant;
}): ReactElement => (
  <div aria-hidden="true" className={`animate-pulse ${VARIANTS[variant]} ${className}`} />
);

/**
 * The wrapper of a loading state.
 * @param props - The component's props.
 * @param props.label - What a screen reader hears.
 * @param props.children - The shapes.
 * @returns The wrapper.
 * @example
 * <SkeletonStatus label="Reading the document..."><Skeleton className="h-8 w-64" /></SkeletonStatus>
 */
export const SkeletonStatus = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}): ReactElement => (
  <div role="status" className="flex flex-col gap-8">
    <span className="sr-only">{label}</span>
    {children}
  </div>
);
