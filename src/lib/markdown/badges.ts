/**
 * @file Turns the address of a shields.io static badge into the text and colour of the badge, so
 * the badge can be drawn by the app itself. Nothing is ever fetched from the badge service: the
 * whole badge is in its address, and the content security policy would not allow the request
 * anyway.
 *
 * Only static badges are understood, the ones whose label, message and colour are written in the
 * address. A badge that has to ask a service for its value, such as a build status, is not, and
 * is shown as its alt text like any other image that cannot be shown.
 */

/** A badge, ready to be drawn. */
export type Badge = {
  /** The left part. Empty when the badge has none. */
  label: string;
  /** The right part. */
  message: string;
  /** The name of one of the colours in {@link BADGE_COLOURS}. */
  colour: string;
};

/** The only host whose badges are drawn. */
export const BADGE_HOST = "img.shields.io";

const MAX_TEXT = 60;
// Control characters are removed, so a badge cannot carry anything but readable text.
const CONTROL = /\p{Cc}/gu;

/**
 * The colours a badge can have, by name, as the red, green and blue of each. A badge in any other
 * colour gets the nearest of these, because the app draws colours with a stylesheet, which can
 * only name a fixed few, and an inline style would be blocked by the content security policy.
 */
export const BADGE_COLOURS: Readonly<Record<string, readonly [number, number, number]>> = {
  brightgreen: [0x44, 0xcc, 0x11],
  green: [0x97, 0xca, 0x00],
  yellowgreen: [0xa4, 0xa6, 0x1d],
  yellow: [0xdf, 0xb3, 0x17],
  orange: [0xfe, 0x7d, 0x37],
  red: [0xe0, 0x5d, 0x44],
  blue: [0x00, 0x7e, 0xc6],
  purple: [0x82, 0x50, 0xdf],
  lightgrey: [0x9f, 0x9f, 0x9f],
  gray: [0x55, 0x55, 0x55],
  black: [0x1f, 0x23, 0x28],
};

// The names shields.io accepts for the colours above, and the meanings it gives a few words.
const COLOUR_ALIASES: Readonly<Record<string, string>> = {
  grey: "lightgrey",
  lightgray: "lightgrey",
  inactive: "lightgrey",
  success: "brightgreen",
  important: "orange",
  critical: "red",
  informational: "blue",
  darkgrey: "gray",
  darkgray: "gray",
};

/**
 * Picks the colour a badge is drawn in.
 * @param value - What the address says: a name, or a hex colour with three or six digits.
 * @returns The name of one of the colours in {@link BADGE_COLOURS}. Anything that is not a colour
 * is light grey, which is what shields.io shows for it.
 * @example
 * badgeColour("2EA043"); // "brightgreen"
 * badgeColour("success"); // "brightgreen"
 */
export const badgeColour = (value: string): string => {
  const name = value.trim().toLowerCase().replace(/^#/, "");
  const alias = COLOUR_ALIASES[name] ?? name;
  if (Object.hasOwn(BADGE_COLOURS, alias)) {
    return alias;
  }
  const hex = /^([0-9a-f]{3}|[0-9a-f]{6})$/.exec(name)?.[1];
  if (!hex) {
    return "lightgrey";
  }
  const full = hex.length === 3 ? [...hex].map((digit) => digit + digit).join("") : hex;
  const rgb = [0, 2, 4].map((at) => Number.parseInt(full.slice(at, at + 2), 16));
  let nearest = "lightgrey";
  let best = Number.POSITIVE_INFINITY;
  for (const [candidate, [r, g, b]] of Object.entries(BADGE_COLOURS)) {
    const distance = (rgb[0]! - r) ** 2 + (rgb[1]! - g) ** 2 + (rgb[2]! - b) ** 2;
    if (distance < best) {
      best = distance;
      nearest = candidate;
    }
  }
  return nearest;
};

/**
 * Cleans a piece of badge text.
 * @param text - Text from an address.
 * @returns The text without control characters and cut to a sensible length.
 */
const clean = (text: string): string => text.replace(CONTROL, "").trim().slice(0, MAX_TEXT);

/**
 * Reads the label, message and colour out of the path of a static badge, where a `-` separates
 * them, `--` is a `-`, `__` is a `_` and a single `_` is a space.
 * @param spec - The part of the path after `/badge/`, decoded and without its file extension.
 * @returns The three parts.
 */
const readSpec = (spec: string): { label: string; message: string; colour: string } => {
  const dash = "\u0001";
  const underscore = "\u0002";
  const parts = spec
    .replaceAll("--", dash)
    .replaceAll("__", underscore)
    .split("-")
    .map((part) => part.replaceAll("_", " ").replaceAll(dash, "-").replaceAll(underscore, "_"));
  if (parts.length === 1) {
    return { label: "", message: parts[0] ?? "", colour: "lightgrey" };
  }
  if (parts.length === 2) {
    return { label: "", message: parts[0] ?? "", colour: parts[1] ?? "" };
  }
  return {
    label: parts[0] ?? "",
    message: parts.slice(1, -1).join("-"),
    colour: parts.at(-1) ?? "",
  };
};

/**
 * Reads a shields.io static badge from its address.
 * @param address - The badge's address.
 * @returns The badge, or null when the address is not one on the badge host, is not a static
 * badge, or has no message to show.
 * @example
 * parseBadge(new URL("https://img.shields.io/badge/status-active-2EA043"));
 * // { label: "status", message: "active", colour: "brightgreen" }
 */
export const parseBadge = (address: URL): Badge | null => {
  if (address.hostname !== BADGE_HOST || address.protocol !== "https:") {
    return null;
  }
  let fields: { label: string; message: string; colour: string } | null = null;
  if (address.pathname === "/static/v1") {
    fields = {
      label: address.searchParams.get("label") ?? "",
      message: address.searchParams.get("message") ?? "",
      colour: address.searchParams.get("color") ?? "lightgrey",
    };
  } else if (address.pathname.startsWith("/badge/")) {
    let spec: string;
    try {
      spec = decodeURIComponent(address.pathname.slice("/badge/".length));
    } catch {
      return null;
    }
    fields = readSpec(spec.replace(/\.(svg|png|jpg|gif)$/i, ""));
  }
  if (!fields) {
    return null;
  }
  const message = clean(fields.message);
  return message === ""
    ? null
    : { label: clean(fields.label), message, colour: badgeColour(fields.colour) };
};
