/**
 * @file What a diagram's SVG may contain: the elements and attributes Mermaid 13 can write, without
 * the ones that name an address. A name that is not listed is refused, whatever it is, so this is
 * the policy and `diagram-svg.ts` is the code that applies it.
 */

// Mermaid draws every label as SVG text, so there is no `foreignObject`, no HTML and no `style`
// element. It can also write `image` and `animateMotion`, which are left out: the first loads an
// address, and no diagram the app draws needs the second.
export const ALLOWED_ELEMENTS = new Set([
  "svg",
  "g",
  "defs",
  "title",
  "desc",
  "path",
  "rect",
  "circle",
  "ellipse",
  "line",
  "polyline",
  "polygon",
  "text",
  "tspan",
  "a",
  "linearGradient",
  "stop",
  "animate",
]);

// Presentation and geometry only. There is no `href`, no `xlink:href`, no `src` and nothing that
// starts with `on`: a name that is not listed is refused, whatever it is.
export const ALLOWED_ATTRIBUTES = new Set([
  "attributeName",
  "class",
  "clip-rule",
  "color",
  "cursor",
  "cx",
  "cy",
  "d",
  "dominant-baseline",
  "dur",
  "dx",
  "dy",
  "fill",
  "fill-opacity",
  "fill-rule",
  "filter",
  "font-family",
  "font-size",
  "font-style",
  "font-weight",
  "from",
  "gradientUnits",
  "height",
  "id",
  "letter-spacing",
  "offset",
  "opacity",
  "pointer-events",
  "points",
  "preserveAspectRatio",
  "r",
  "repeatCount",
  "role",
  "rx",
  "ry",
  "stop-color",
  "stop-opacity",
  "stroke",
  "stroke-dasharray",
  "stroke-dashoffset",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-miterlimit",
  "stroke-opacity",
  "stroke-width",
  "style",
  "text-anchor",
  "text-decoration",
  "to",
  "transform",
  "viewBox",
  "width",
  "x",
  "x1",
  "x2",
  "xml:space",
  "xmlns",
  "y",
  "y1",
  "y2",
]);

const NUMBER = /^-?\d+(?:\.\d+)?$/;

// The attributes that are safe only with some values. An animation can change any attribute it
// names, a link's address included, so the one it may name is the offset that moves the dashes of
// an animated edge. A cursor can load a picture from an address, so only the keyword is allowed.
const ALLOWED_VALUES: ReadonlyMap<string, RegExp> = new Map([
  ["attributeName", /^stroke-dashoffset$/],
  ["cursor", /^pointer$/],
  ["dur", NUMBER],
  ["from", NUMBER],
  ["pointer-events", /^(?:none|all|visiblePainted)$/],
  ["repeatCount", /^indefinite$/],
  ["stroke-miterlimit", NUMBER],
  ["to", NUMBER],
]);

/**
 * Whether an attribute name is one a diagram may have.
 * @param name - The attribute's name.
 * @returns True for the listed names and for `data-` and `aria-` ones.
 */
export const allowedAttribute = (name: string): boolean =>
  ALLOWED_ATTRIBUTES.has(name) || /^(?:data|aria)-[a-z0-9-]+$/i.test(name);

/**
 * Whether an attribute's value is one a diagram may give it. Most attributes take any value here,
 * because `diagram-svg.ts` checks the ones that hold CSS, a namespace or a size.
 * @param name - The attribute's name.
 * @param value - Its value.
 * @returns False when the attribute is limited to certain values and this is not one of them.
 * @example
 * allowedValue("cursor", "pointer"); // true
 * allowedValue("cursor", "url(https://example.com/x), auto"); // false
 */
export const allowedValue = (name: string, value: string): boolean =>
  ALLOWED_VALUES.get(name)?.test(value) ?? true;
