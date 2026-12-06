/**
 * @file Colours source code with Shiki. The output is a list of tokens, each with the classes that
 * colour it, and never an inline style, because the page's Content Security Policy blocks those.
 * The classes are defined by a stylesheet that is made from the same two themes, so every colour
 * a token can get has a rule.
 */

import { createHighlighterCoreSync } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import bash from "shiki/langs/bash.mjs";
import c from "shiki/langs/c.mjs";
import cpp from "shiki/langs/cpp.mjs";
import csharp from "shiki/langs/csharp.mjs";
import css from "shiki/langs/css.mjs";
import diff from "shiki/langs/diff.mjs";
import dockerfile from "shiki/langs/dockerfile.mjs";
import go from "shiki/langs/go.mjs";
import graphql from "shiki/langs/graphql.mjs";
import html from "shiki/langs/html.mjs";
import ini from "shiki/langs/ini.mjs";
import java from "shiki/langs/java.mjs";
import javascript from "shiki/langs/javascript.mjs";
import json from "shiki/langs/json.mjs";
import jsonc from "shiki/langs/jsonc.mjs";
import jsx from "shiki/langs/jsx.mjs";
import kotlin from "shiki/langs/kotlin.mjs";
import make from "shiki/langs/make.mjs";
import markdown from "shiki/langs/markdown.mjs";
import php from "shiki/langs/php.mjs";
import powershell from "shiki/langs/powershell.mjs";
import python from "shiki/langs/python.mjs";
import ruby from "shiki/langs/ruby.mjs";
import rust from "shiki/langs/rust.mjs";
import sql from "shiki/langs/sql.mjs";
import swift from "shiki/langs/swift.mjs";
import toml from "shiki/langs/toml.mjs";
import tsx from "shiki/langs/tsx.mjs";
import typescript from "shiki/langs/typescript.mjs";
import xml from "shiki/langs/xml.mjs";
import yaml from "shiki/langs/yaml.mjs";
import oneDarkPro from "shiki/themes/one-dark-pro.mjs";
import oneLight from "shiki/themes/one-light.mjs";

/** The two themes, one for each colour scheme the page can be in. */
export const THEMES = { light: oneLight, dark: oneDarkPro } as const;

/** A piece of a line that is coloured as one. */
export type HighlightToken = {
  /** The text, exactly as it was in the source. */
  content: string;
  /** The light and dark colours as lower case hex digits without the `#`, or null for none. */
  light: string | null;
  dark: string | null;
  /** Shiki's font style flags: 1 is italic, 2 is bold and 4 is underline. */
  fontStyle: number;
};

// Past these limits a block is shown plain. A grammar can take a long time on a very long line, and
// the file is not trusted, so the work is capped in size and in time.
const MAX_CODE_LENGTH = 50_000;
const MAX_LINE_LENGTH = 2_000;
const TIME_LIMIT_MS = 500;

const highlighter = createHighlighterCoreSync({
  themes: [oneLight, oneDarkPro],
  langs: [
    bash,
    c,
    cpp,
    csharp,
    css,
    diff,
    dockerfile,
    go,
    graphql,
    html,
    ini,
    java,
    javascript,
    json,
    jsonc,
    jsx,
    kotlin,
    make,
    markdown,
    php,
    powershell,
    python,
    ruby,
    rust,
    sql,
    swift,
    toml,
    tsx,
    typescript,
    xml,
    yaml,
  ],
  engine: createJavaScriptRegexEngine(),
});

/**
 * Turns a colour from a theme into the form used in class names.
 * @param color - A colour such as `#6A737D`, or nothing.
 * @returns The hex digits in lower case, or null when there is no usable colour.
 */
const hexOf = (color: string | undefined): string | null => {
  const hex = color?.replace(/^#/, "").toLowerCase();
  return hex && /^[0-9a-f]{3,8}$/.test(hex) ? hex : null;
};

/**
 * Whether a language is one the highlighter knows, by name or by alias.
 * @param lang - A language name taken from a code fence, such as `ts` or `bash`.
 * @returns True when it can be highlighted.
 * @example
 * isKnownLanguage("sh"); // true
 */
export const isKnownLanguage = (lang: string): boolean =>
  highlighter.getLoadedLanguages().includes(lang.toLowerCase());

/**
 * Splits source code into lines of coloured tokens.
 * @param code - The code, without its final newline.
 * @param lang - A language that `isKnownLanguage` accepts.
 * @returns The lines, or null when the code is too large or the grammar gave up, in which case it
 * should be shown without colour.
 */
export const highlight = (code: string, lang: string): HighlightToken[][] | null => {
  if (code.length > MAX_CODE_LENGTH) {
    return null;
  }
  try {
    return highlighter
      .codeToTokensWithThemes(code, {
        lang: lang.toLowerCase(),
        themes: { light: "one-light", dark: "one-dark-pro" },
        tokenizeMaxLineLength: MAX_LINE_LENGTH,
        tokenizeTimeLimit: TIME_LIMIT_MS,
      })
      .map((line) =>
        line.map((token) => ({
          content: token.content,
          light: hexOf(token.variants.light?.color),
          dark: hexOf(token.variants.dark?.color),
          fontStyle: Number(token.variants.light?.fontStyle ?? 0),
        })),
      );
  } catch {
    return null;
  }
};

/**
 * Lists every colour a theme can give a token.
 * @param theme - One of the two themes.
 * @returns The colours as lower case hex digits without the `#`, without repeats, in order.
 */
export const colorsOf = (theme: (typeof THEMES)[keyof typeof THEMES]): string[] => {
  const all = [
    theme.colors?.["editor.foreground"],
    ...(theme.tokenColors ?? []).map((rule) => rule.settings?.foreground),
  ].flatMap((color) => hexOf(color) ?? []);
  return [...new Set(all)].sort();
};
