/**
 * @file The response headers that do not change from one request to the next. `next.config.ts`
 * sends them on every route, including static files and responses the proxy builds itself, so
 * none of them depends on a request reaching a page.
 */

/** A response header. */
export type Header = { key: string; value: string };

/**
 * Features the app never uses, turned off for the page and for anything it embeds. An empty
 * allowlist `()` means no origin may use the feature.
 */
const PERMISSIONS_POLICY = [
  "accelerometer",
  "autoplay",
  "camera",
  "display-capture",
  "fullscreen",
  "geolocation",
  "gyroscope",
  "magnetometer",
  "microphone",
  "midi",
  "payment",
  "publickey-credentials-get",
  "usb",
  "xr-spatial-tracking",
]
  .map((feature) => `${feature}=()`)
  .join(", ");

/**
 * Headers for every response. HSTS lasts two years and covers subdomains, without the preload
 * flag, because joining the preload list is hard to undo.
 */
export const SECURITY_HEADERS: readonly Header[] = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: PERMISSIONS_POLICY },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];
