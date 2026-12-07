/**
 * @file Checks the SVG that Mermaid produces before it is shown. Mermaid sanitises what it draws,
 * but the diagram's source comes from a file that is not trusted, so the result is checked again
 * here against a short allowlist, and anything that is not on it is refused. The picture is then
 * shown in an `img`, where a browser runs no script and loads nothing, so these checks are a
 * second layer under that one and not the only one.
 *
 * It reads the SVG as text instead of through a browser's parser, so it can be tested without a
 * browser and treats anything it cannot read exactly as unsafe: a comment, a processing
 * instruction, a stray `<` and a tag that does not close are all refusals.
 */

/** What the page needs to show a checked picture. */
export type SvgInfo = {
  /** The picture's width in pixels, from its view box. */
  width: number;
  /** The picture's height in pixels, from its view box. */
  height: number;
};

/** The longest SVG that is accepted, in characters. */
export const MAX_SVG_CHARS = 2_000_000;
/** The largest width or height of a picture that is accepted, in pixels. */
export const MAX_SVG_SIZE = 10_000;

// The elements the diagrams Mermaid draws are made of. `div` and a few inline elements are the
// labels inside `foreignObject`, which some diagram types use even without HTML labels.
const ALLOWED_ELEMENTS = new Set([
  "svg",
  "g",
  "defs",
  "style",
  "title",
  "desc",
  "switch",
  "symbol",
  "marker",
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
  "foreignObject",
  "linearGradient",
  "radialGradient",
  "stop",
  "filter",
  "feDropShadow",
  "feGaussianBlur",
  "feOffset",
  "feBlend",
  "feMerge",
  "feMergeNode",
  "feFlood",
  "feComposite",
  "feColorMatrix",
  "clipPath",
  "mask",
  "pattern",
  "div",
  "span",
  "p",
  "br",
  "b",
  "i",
  "u",
  "em",
  "strong",
  "code",
  "sub",
  "sup",
  "small",
]);

// Presentation and geometry only. There is no `href`, no `xlink:href`, no `src` and nothing that
// starts with `on`: a name that is not listed is refused, whatever it is.
const ALLOWED_ATTRIBUTES = new Set([
  "alignment-baseline",
  "baseline-shift",
  "class",
  "clip-path",
  "clip-rule",
  "clipPathUnits",
  "color",
  "cx",
  "cy",
  "d",
  "dominant-baseline",
  "dx",
  "dy",
  "fill",
  "fill-opacity",
  "fill-rule",
  "filter",
  "flood-color",
  "flood-opacity",
  "font-family",
  "font-size",
  "font-style",
  "font-weight",
  "fx",
  "fy",
  "gradientTransform",
  "gradientUnits",
  "height",
  "id",
  "in",
  "in2",
  "letter-spacing",
  "marker-end",
  "marker-mid",
  "marker-start",
  "markerHeight",
  "markerUnits",
  "markerWidth",
  "mask",
  "mode",
  "name",
  "offset",
  "opacity",
  "orient",
  "overflow",
  "patternUnits",
  "points",
  "preserveAspectRatio",
  "r",
  "refX",
  "refY",
  "result",
  "role",
  "rx",
  "ry",
  "stdDeviation",
  "stop-color",
  "stop-opacity",
  "stroke",
  "stroke-dasharray",
  "stroke-dashoffset",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-opacity",
  "stroke-width",
  "style",
  "text-anchor",
  "text-decoration",
  "transform",
  "transform-origin",
  "type",
  "values",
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

const NAMESPACES = new Set(["http://www.w3.org/2000/svg", "http://www.w3.org/1999/xhtml"]);

// A start or end tag, with every attribute quoted. A value cannot hold `<`, so a tag cannot be
// closed early or opened inside a value.
const TAG =
  /<(\/?)([A-Za-z][A-Za-z0-9]*)((?:\s+[A-Za-z_:][-A-Za-z0-9_:.]*\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*(\/?)>/y;
const ATTRIBUTE = /([A-Za-z_:][-A-Za-z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
const VIEW_BOX =
  /^\s*-?\d+(?:\.\d+)?[\s,]+-?\d+(?:\.\d+)?[\s,]+(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)\s*$/;
// Void elements have no end tag.
const VOID = new Set(["br"]);

/**
 * Whether an attribute name is one a diagram may have.
 * @param name - The attribute's name.
 * @returns True for the listed names and for `data-` and `aria-` ones.
 */
const allowedAttribute = (name: string): boolean =>
  ALLOWED_ATTRIBUTES.has(name) || /^(?:data|aria)-[a-z0-9-]+$/i.test(name);

/**
 * Decides whether a piece of CSS can only style things. A stylesheet cannot run script, but it can
 * ask for another address and an old browser could treat some values as code, so anything that
 * names an address other than a part of the same picture, imports something, or hides what it
 * means behind an escape is refused.
 * @param css - The text of a `style` element or a `style` attribute.
 * @returns Whether it holds nothing but ordinary declarations and rules.
 * @example
 * isInertCss("fill: red; stroke-width: 2"); // true
 * isInertCss("background: url(https://example.com/x)"); // false
 */
export const isInertCss = (css: string): boolean =>
  !/[\\<]/.test(css) &&
  !/@import|@font-face|expression\s*\(|javascript:|behaviou?r\s*:|-moz-binding/i.test(css) &&
  !/url\s*\(\s*(?!["']?#)/i.test(css) &&
  !/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);)/i.test(css);

/**
 * Checks an SVG and finds its size.
 * @param svg - The SVG text Mermaid returned.
 * @returns The size to show it at, or null when the SVG is not one the app will show.
 * @example
 * inspectSvg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 20"></svg>');
 * // { width: 10, height: 20 }
 */
export const inspectSvg = (svg: string): SvgInfo | null => {
  if (svg.length === 0 || svg.length > MAX_SVG_CHARS) {
    return null;
  }
  const open: string[] = [];
  let info: SvgInfo | null = null;
  let styleText = "";
  let rootClosed = false;
  let position = 0;
  while (position < svg.length) {
    if (svg[position] !== "<") {
      const next = svg.indexOf("<", position);
      const text = svg.slice(position, next < 0 ? svg.length : next);
      if (open.length === 0 && text.trim() !== "") {
        return null;
      }
      if (open.at(-1) === "style") {
        styleText += text;
      }
      position = next < 0 ? svg.length : next;
      continue;
    }
    TAG.lastIndex = position;
    const match = TAG.exec(svg);
    if (!match) {
      return null;
    }
    const [whole, closing, name, attributes, selfClosing] = match as unknown as [
      string,
      string,
      string,
      string,
      string,
    ];
    position += whole.length;
    if (closing) {
      if (selfClosing || open.pop() !== name) {
        return null;
      }
      if (name === "style" && !isInertCss(styleText)) {
        return null;
      }
      if (name === "style") {
        styleText = "";
      }
      rootClosed = open.length === 0;
      continue;
    }
    if (rootClosed || !ALLOWED_ELEMENTS.has(name) || (open.length === 0 && name !== "svg")) {
      return null;
    }
    const seen = new Set<string>();
    for (const attribute of attributes.matchAll(ATTRIBUTE)) {
      const attributeName = attribute[1] as string;
      const value = attribute[2] ?? attribute[3] ?? "";
      if (seen.has(attributeName) || !allowedAttribute(attributeName)) {
        return null;
      }
      seen.add(attributeName);
      if (attributeName === "xmlns" && !NAMESPACES.has(value)) {
        return null;
      }
      if (attributeName === "style" && !isInertCss(value)) {
        return null;
      }
      if (/^(?:marker-\w+|filter|clip-path|mask|fill|stroke)$/.test(attributeName)) {
        if (/url\s*\(\s*(?!["']?#)/i.test(value)) {
          return null;
        }
      }
      if (open.length === 0 && attributeName === "viewBox") {
        const box = VIEW_BOX.exec(value);
        const width = Number(box?.[1]);
        const height = Number(box?.[2]);
        if (
          !box ||
          !(width > 0) ||
          !(height > 0) ||
          width > MAX_SVG_SIZE ||
          height > MAX_SVG_SIZE
        ) {
          return null;
        }
        info = { width: Math.ceil(width), height: Math.ceil(height) };
      }
    }
    if (open.length === 0 && !seen.has("xmlns")) {
      return null;
    }
    if (selfClosing || VOID.has(name)) {
      rootClosed = open.length === 0;
    } else {
      open.push(name);
    }
  }
  return open.length === 0 && rootClosed ? info : null;
};
