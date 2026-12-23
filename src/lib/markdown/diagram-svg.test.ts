/**
 * @file Tests for the check on the SVG that the browser draws from a Mermaid diagram. The SVGs
 * here are made up; `draw-diagram.test.ts` checks the ones Mermaid itself draws.
 */

import { describe, expect, it } from "vitest";

import { MAX_SVG_CHARS, MAX_SVG_SIZE, inspectSvg, isInertCss } from "./diagram-svg";

const SVG_NS = 'xmlns="http://www.w3.org/2000/svg"';

/**
 * Builds an SVG the way Mermaid does, with the parts under test inside.
 * @param inner - What goes inside the root element.
 * @param attributes - The root element's attributes. By default a namespace and a view box.
 * @returns The SVG text.
 */
const svg = (inner = "", attributes = `${SVG_NS} viewBox="0 0 120.5 80"`): string =>
  `<svg ${attributes}>${inner}</svg>`;

describe("inspectSvg", () => {
  it("accepts a diagram and reads its size from the view box, rounded up", () => {
    expect(inspectSvg(svg('<g><rect x="1" y="2" width="3" height="4" class="a"/></g>'))).toEqual({
      width: 121,
      height: 80,
    });
  });

  it("accepts the styles, gradients, icons and animations Mermaid makes", () => {
    const real = svg(
      `<defs><linearGradient id="g" gradientUnits="objectBoundingBox"><stop offset="0" stop-color="#eee"/></linearGradient></defs>` +
        `<g transform="translate(1, 2)" cursor="pointer" pointer-events="none"><a><path d="M 0 0" fill="url(#g)" stroke-miterlimit="10"/></a>` +
        `<rect filter="drop-shadow(4px 4px 0 rgb(0 0 0 / 0.06))"/>` +
        `<g><path d="M 0 0"/><animate attributeName="stroke-dashoffset" from="900" to="0" dur="20" repeatCount="indefinite"/></g>` +
        `<text x="1" y="1" style="font-family: &quot;Open Sans&quot;;"><tspan>t &lt; u</tspan></text></g>`,
      `${SVG_NS} id="a" width="100%" style="max-width:500px" viewBox="-5 -5 500 300" role="img" aria-roledescription="flowchart"`,
    );

    expect(inspectSvg(real)).toEqual({ width: 500, height: 300 });
  });

  it.each([
    ["a script element", svg("<script>alert(1)</script>")],
    ["an event handler", svg('<g onclick="alert(1)"/>')],
    ["an onload on the root", svg("", `${SVG_NS} viewBox="0 0 1 1" onload="alert(1)"`)],
    ["a link", svg('<a href="javascript:alert(1)"><text>x</text></a>')],
    ["a link to another address", svg('<a href="https://example.com/"><text>x</text></a>')],
    ["an xlink link", svg('<use xlink:href="#a"/>')],
    ["an image", svg('<image href="https://example.com/x.png"/>')],
    ["HTML in the picture", svg("<foreignObject><div>x</div></foreignObject>")],
    ["an element that is not listed", svg('<set attributeName="stroke-dashoffset"/>')],
    ["an animation of a link's address", svg('<animate attributeName="href" to="0"/>')],
    [
      "an animation to a value that is not a number",
      svg('<animate attributeName="stroke-dashoffset" to="javascript:alert(1)"/>'),
    ],
    ["a cursor from another address", svg('<g cursor="url(https://example.com/x), auto"/>')],
    ["a comment", svg("<!-- a comment -->")],
    ["a processing instruction", `<?xml version="1.0"?>${svg()}`],
    ["a doctype", `<!DOCTYPE svg [<!ENTITY x "y">]>${svg()}`],
    ["CDATA", svg("<text><![CDATA[a]]></text>")],
    ["an unquoted attribute", svg("<g id=a/>")],
    ["a stray less-than sign", svg("<text>a < b</text>")],
    ["a tag that does not close", svg("<g><rect/>")],
    ["a tag that closes the wrong element", svg("<g><text></g></text>")],
    ["an end tag with nothing open", `${svg()}</g>`],
    ["a second root element", `${svg()}${svg()}`],
    ["text outside the root", `x${svg()}`],
    ["a root that is not svg", `<g ${SVG_NS}></g>`],
    ["a namespace that is not SVG", svg("", 'xmlns="http://example.com/" viewBox="0 0 1 1"')],
    ["no namespace", svg("", 'viewBox="0 0 1 1"')],
    ["a repeated attribute", svg('<g id="a" id="b"/>')],
    ["no view box", svg("", SVG_NS)],
    ["a view box that is not four numbers", svg("", `${SVG_NS} viewBox="0 0 10"`)],
    ["a view box of no area", svg("", `${SVG_NS} viewBox="0 0 0 10"`)],
    ["a view box that is too large", svg("", `${SVG_NS} viewBox="0 0 ${MAX_SVG_SIZE + 1} 10"`)],
    ["a view box with a negative size", svg("", `${SVG_NS} viewBox="0 0 -10 10"`)],
    ["a fill that names another address", svg('<rect fill="url(https://example.com/x#a)"/>')],
    [
      "a fill that hides an address behind an escape",
      svg('<rect fill="u\\72l(https://e.com/x)"/>'),
    ],
    ["a stylesheet", svg("<style>a{fill:red}</style>")],
    [
      "a style that asks for another address",
      svg('<g style="background: url(https://example.com/x)"/>'),
    ],
    ["a style with an escape", svg('<g style="background:u\\72l(https://example.com/x)"/>')],
    ["a style that closes its element early", svg('<g style="a</style><script>"/>')],
    ["an empty text", ""],
    ["a text that is too long", svg(`<text>${"a".repeat(MAX_SVG_CHARS)}</text>`)],
  ])("refuses %s", (_, text) => {
    expect(inspectSvg(text)).toBeNull();
  });

  it("is not fooled by markup inside an attribute value", () => {
    expect(inspectSvg(svg('<g data-x="&lt;script&gt;" id="a>b"/>'))).not.toBeNull();
    expect(inspectSvg(svg('<g id="a"><script/></g>'))).toBeNull();
    expect(inspectSvg(svg("<g id='x\" onclick=\"alert(1)'/>"))).not.toBeNull();
  });
});

describe("isInertCss", () => {
  it("accepts ordinary declarations and references to a part of the same picture", () => {
    expect(isInertCss("fill: red; stroke-width: 2;")).toBe(true);
    expect(isInertCss('a > b { marker-end: url("#m"); fill: url(#g) }')).toBe(true);
    expect(isInertCss("font-family: &quot;Open Sans&quot;")).toBe(true);
  });

  it.each([
    "background: url(https://example.com/x)",
    "background: URL( 'data:text/html,x')",
    "@import 'x.css';",
    "@font-face { src: url(x) }",
    "width: expression(alert(1))",
    "behavior: url(#x)",
    "-moz-binding: url(x)",
    "background: u\\72l(x)",
    "</style><script>",
    "a &foo; b",
  ])("refuses %j", (css) => {
    expect(isInertCss(css)).toBe(false);
  });
});
