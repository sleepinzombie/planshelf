/**
 * @file Puts a rendered page in the app's frame and in a complete document, using the stylesheets of
 * the build, so the picture looks as the app does.
 */

import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect } from "vitest";

import { AppFrame } from "@/components/shell/app-frame";
import { CommandPalette } from "@/components/shell/command-palette/command-palette";
import { ProjectLinks, Sidebar } from "@/components/shell/sidebar/sidebar";
import { SidebarToggle } from "@/components/shell/sidebar/sidebar-toggle";
import { summarise } from "@/lib/catalog/summary";
import { appVersion } from "@/lib/changelog/load";

import { entries } from "../fixtures/repository";
import { where } from "./location";

/** Where the build puts its stylesheets and fonts, and where the pages are written. */
export const CHUNKS = path.join(".next", "static", "chunks");

/** The built stylesheets and the classes that set the font variables. */
export type BuiltAssets = { css: string[]; fonts: string };

/**
 * Finds the built stylesheets and the two classes that set the font variables. The build splits the
 * styles over several files, and the page needs all of them.
 * The public home page has two fonts of its own, whose classes are added when the build has them.
 * @returns The stylesheets' file names, and the class names that set the fonts.
 */
export const builtAssets = (): BuiltAssets => {
  const css = readdirSync(CHUNKS).filter((name) => name.endsWith(".css"));
  const text = css.map((name) => readFileSync(path.join(CHUNKS, name), "utf8")).join("\n");
  const sans = /\.([\w-]+)\{--font-geist-sans:/.exec(text)?.[1];
  const mono = /\.([\w-]+)\{--font-geist-mono:/.exec(text)?.[1];
  if (!sans || !mono || css.length === 0 || !text.includes(".markdown-body")) {
    throw new Error("Build the app first: the stylesheets or their font classes were not found.");
  }
  const site = ["display", "mono"].map(
    (face) => new RegExp(`\\.([\\w-]+)\\{--font-red-hat-${face}:`).exec(text)?.[1],
  );
  return { css, fonts: [sans, mono, ...site].filter(Boolean).join(" ") };
};

/**
 * Renders a page inside the app's frame, with the made-up projects in the sidebar.
 * @param page - The page's content.
 * @param options - Where the page is and how the frame looks.
 * @param options.path - The page's address.
 * @param options.query - The page's query string, without the question mark.
 * @param options.collapsed - Whether the sidebar is a rail of icons.
 * @param options.refresh - The header's refresh button, when the picture shows one of its states.
 * @returns The HTML of the frame and the page.
 */
export const framed = (
  page: ReactElement,
  options: { path: string; query?: string; collapsed?: boolean; refresh?: ReactElement },
): string => {
  where.path = options.path;
  where.query = options.query ?? "";
  const projects = summarise(entries);
  const sidebar = createElement(Sidebar, {
    login: "example-user",
    toggle: createElement(SidebarToggle),
    version: appVersion(),
  });
  const { collapsed, refresh } = options;
  const frameProps = { collapsed, refresh, sidebar, children: page };
  const html = renderToStaticMarkup(
    createElement("div", null, createElement(AppFrame, frameProps), createElement(CommandPalette)),
  );
  // The project list reads the repository, so the render shows its placeholder. Swap in the real
  // links, made from the same component, so the sidebar looks as it does when the list has loaded.
  const placeholder =
    /<div role="status" aria-label="Reading the projects"[^>]*>(?:<div[^>]*><\/div>)+<\/div>/;
  expect(html).toMatch(placeholder);
  return html.replace(placeholder, renderToStaticMarkup(createElement(ProjectLinks, { projects })));
};

/**
 * Wraps a frame in a complete document, in one colour scheme. Transitions are off, or a picture could
 * be taken while a link is still fading from the browser's own blue to its colour.
 * @param body - The HTML of the page.
 * @param theme - The colour scheme.
 * @param assets - The built stylesheets and font classes.
 * @param assets.css - The stylesheets' file names.
 * @param assets.fonts - The classes that set the font variables.
 * @returns The document.
 */
export const pageDocument = (body: string, theme: "light" | "dark", assets: BuiltAssets): string =>
  `<!doctype html><html lang="en" data-theme="${theme}" class="${assets.fonts} h-full antialiased"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${assets.css.map((name) => `<link rel="stylesheet" href="${name}">`).join("")}<style>*{transition:none!important}</style></head><body class="min-h-full flex flex-col">${body}</body></html>`;
