/**
 * @file Tests for the check on the SVG that the browser draws from a Mermaid diagram. Drawing
 * itself needs a browser and is checked there. The SVGs here are made up.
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

  it("accepts the styles and labels Mermaid makes", () => {
    const real = svg(
      `<style>#a{font-family:Arial,sans-serif;fill:#333;}#a .n > rect{stroke:#9370db !important;}</style>` +
        `<defs><marker id="m" markerWidth="8"><path d="M 0 0 L 10 5" style="stroke-width: 1; stroke-dasharray: 1, 0;"/></marker></defs>` +
        `<g transform="translate(1, 2)"><path d="M 0 0" marker-end="url(#m)" fill="url(#g)"/>` +
        `<foreignObject width="10" height="10"><div xmlns="http://www.w3.org/1999/xhtml" style="display: table; height: 100%;"><span>a &lt; b<br/>c</span></div></foreignObject>` +
        `<text x="1" y="1" style="font-family: &quot;Open Sans&quot;;"><tspan>t</tspan></text></g>`,
      `${SVG_NS} id="a" width="100%" style="max-width: 500px;" viewBox="-5 -5 500 300" role="graphics-document document" aria-roledescription="flowchart-v2"`,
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
    ["a frame", svg('<foreignObject><iframe src="x"></iframe></foreignObject>')],
    ["an HTML image", svg('<foreignObject><img src="x" onerror="alert(1)"/></foreignObject>')],
    ["an element that is not listed", svg('<animate attributeName="x"/>')],
    ["a comment", svg("<!-- a comment -->")],
    ["a processing instruction", `<?xml version="1.0"?>${svg()}`],
    ["a doctype", `<!DOCTYPE svg [<!ENTITY x "y">]>${svg()}`],
    ["CDATA", svg("<style><![CDATA[a{}]]></style>")],
    ["an unquoted attribute", svg("<g id=a/>")],
    ["a stray less-than sign", svg("<text>a < b</text>")],
    ["a tag that does not close", svg("<g><rect/>")],
    ["a tag that closes the wrong element", svg("<g><text></g></text>")],
    ["an end tag with nothing open", `${svg()}</g>`],
    ["a second root element", `${svg()}${svg()}`],
    ["text outside the root", `x${svg()}`],
    ["a root that is not svg", `<g ${SVG_NS}></g>`],
    [
      "a namespace that is not SVG or XHTML",
      svg("", 'xmlns="http://example.com/" viewBox="0 0 1 1"'),
    ],
    ["no namespace", svg("", 'viewBox="0 0 1 1"')],
    ["a repeated attribute", svg('<g id="a" id="b"/>')],
    ["no view box", svg("", SVG_NS)],
    ["a view box that is not four numbers", svg("", `${SVG_NS} viewBox="0 0 10"`)],
    ["a view box of no area", svg("", `${SVG_NS} viewBox="0 0 0 10"`)],
    ["a view box that is too large", svg("", `${SVG_NS} viewBox="0 0 ${MAX_SVG_SIZE + 1} 10"`)],
    ["a view box with a negative size", svg("", `${SVG_NS} viewBox="0 0 -10 10"`)],
    ["a fill that names another address", svg('<rect fill="url(https://example.com/x#a)"/>')],
    ["a style that imports", svg("<style>@import url(https://example.com/x.css);</style>")],
    [
      "a style that asks for another address",
      svg('<g style="background: url(https://example.com/x)"/>'),
    ],
    ["a style with an escape", svg("<style>a{background:u\\72l(https://example.com/x)}</style>")],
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
