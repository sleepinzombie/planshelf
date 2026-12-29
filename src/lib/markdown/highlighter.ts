/**
 * @file Colours source code with Shiki. The output is a list of tokens, each with the classes that
 * colour it, and never an inline style, because the page's Content Security Policy blocks those.
 * The classes are defined by a stylesheet that is made from the same two themes, so every colour
 * a token can get has a rule.
 */

import { codeToTokensWithThemes, createHighlighterCoreSync } from "shiki/core";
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

// The limit is for one line, and the first lines in a language also pay for compiling its grammar. What
// was compiled is kept, so another try gets further, and a block that is still too slow is shown plain.
const MAX_TRIES = 5;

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

/** Thrown when a line was not finished within the time limit. */
class StoppedEarly extends Error {}

/**
 * Passes on what a grammar made of a line, if it got to the end of it.
 * @param result - The result for the line.
 * @returns The same result.
 */
const finished = <Result extends { stoppedEarly: boolean }>(result: Result): Result => {
  if (result.stoppedEarly) {
    throw new StoppedEarly();
  }
  return result;
};

/**
 * The highlighter with grammars that refuse a line they did not finish. Shiki does not pass on that a
 * line was stopped, and would return it with its rest in one colour. Each grammar is a layer over the
 * real one, which keeps what it compiled and is not changed.
 */
const strict: typeof highlighter = {
  ...highlighter,
  /**
   * Finds a grammar.
   * @param name - The language.
   * @returns The grammar.
   */
  getLanguage: (name) => {
    const grammar = highlighter.getLanguage(name);
    return Object.assign(Object.create(grammar) as typeof grammar, {
      /**
       * Splits a line into tokens with their scopes.
       * @param line - The line, the state before it and the time limit.
       * @returns The tokens and the state after the line.
       */
      tokenizeLine: (...line: Parameters<typeof grammar.tokenizeLine>) =>
        finished(grammar.tokenizeLine(...line)),
      /**
       * Splits a line into tokens in the binary format.
       * @param line - The line, the state before it and the time limit.
       * @returns The tokens and the state after the line.
       */
      tokenizeLine2: (...line: Parameters<typeof grammar.tokenizeLine2>) =>
        finished(grammar.tokenizeLine2(...line)),
    });
  },
};

/**
 * Colours source code once.
 * @param code - The code, without its final newline.
 * @param lang - The name of a known language, in lower case.
 * @returns The lines.
 */
const colour = (code: string, lang: string): HighlightToken[][] =>
  codeToTokensWithThemes(strict, code, {
    lang,
    themes: { light: "one-light", dark: "one-dark-pro" },
    tokenizeMaxLineLength: MAX_LINE_LENGTH,
    tokenizeTimeLimit: TIME_LIMIT_MS,
  }).map((line) =>
    line.map((token) => ({
      content: token.content,
      light: hexOf(token.variants.light?.color),
      dark: hexOf(token.variants.dark?.color),
      fontStyle: Number(token.variants.light?.fontStyle ?? 0),
    })),
  );

/**
 * Splits source code into lines of coloured tokens.
 * @param code - The code, without its final newline.
 * @param lang - A language that `isKnownLanguage` accepts.
 * @returns The lines, or null when the code is too large, too slow to colour or the grammar failed, in
 * which case it should be shown without colour.
 */
export const highlight = (code: string, lang: string): HighlightToken[][] | null => {
  if (code.length > MAX_CODE_LENGTH) {
    return null;
  }
  for (let tries = 0; tries < MAX_TRIES; tries += 1) {
    try {
      return colour(code, lang.toLowerCase());
    } catch (error) {
      if (!(error instanceof StoppedEarly)) {
        return null;
      }
    }
  }
  return null;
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
