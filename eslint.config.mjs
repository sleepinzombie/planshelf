/**
 * @file ESLint flat config: Next.js rules, TypeScript rules, documentation rules, the function
 * style used across the codebase and the rules for which folder may import which. Prettier owns formatting, so the last entry turns
 * off every ESLint rule that would disagree with it.
 */

import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import jsdoc from "eslint-plugin-jsdoc";
import prettier from "eslint-config-prettier/flat";

// Every function-like construct must carry a JSDoc block, whether it is exported or not.
// Inline callbacks (an arrow passed straight to `map` or `it`) are left alone, because the
// call they sit in already says what they do.
const requireJsdoc = {
  "jsdoc/require-jsdoc": [
    "error",
    {
      publicOnly: false,
      require: {
        ArrowFunctionExpression: true,
        ClassDeclaration: true,
        ClassExpression: true,
        FunctionDeclaration: true,
        FunctionExpression: true,
        MethodDefinition: true,
      },
      checkConstructors: true,
      exemptEmptyFunctions: false,
    },
  ],
  // Each file opens with a block tagged `@file` that says what the file is for.
  "jsdoc/require-file-overview": ["error", { tags: { file: { mustExist: true } } }],
  "jsdoc/require-description": "error",
  "jsdoc/require-hyphen-before-param-description": ["error", "always"],
};

// Functions are arrow functions bound with `const`, never `function` declarations or
// expressions. Next.js still needs default exports for pages and layouts; those are written
// as `const Page = () => ...` followed by `export default Page`.
const functionStyle = {
  "func-style": ["error", "expression"],
  "prefer-arrow-callback": ["error", { allowNamedFunctions: false }],
  "no-restricted-syntax": [
    "error",
    {
      selector: "FunctionExpression",
      message: "Use an arrow function bound with const instead of a function expression.",
    },
  ],
};

// Where code may import from. The folders under `src` are layers, and a layer only reaches down:
// `app` may import anything, a feature imports `components`, `hooks` and `lib` but never another
// feature, `components` import `hooks` and `lib`, and `lib` imports only `lib`. Imports across
// folders use the `@/` alias, so these patterns can see where one leads.
const FEATURES = [
  "changelog",
  "dashboard",
  "document",
  "drift",
  "editor",
  "entries",
  "history",
  "search",
  "settings",
  "site",
];

// Every layer lists this too, because a later config replaces the rule's options instead of adding to them.
const upwardImports = {
  group: ["../**"],
  message: "Import across folders with the @/ alias, so the folder rules can see where it goes.",
};

/**
 * Builds the options of the import rule for one place in the tree.
 * @param {string[]} groups - The import paths, as patterns, that are not allowed there.
 * @param {string} message - Why they are not, shown with the error.
 * @param {object[]} [paths] - Single modules that are not allowed, with the same shape ESLint takes.
 * @returns {object} The rule's configuration.
 */
const restrictImports = (groups, message, paths = []) => ({
  "no-restricted-imports": [
    "error",
    { patterns: [...groups.map((group) => ({ group: [group], message })), upwardImports], paths },
  ],
});

const layers = [
  {
    // Server-side `cache` is the one thing from React that logic may use; components and hooks are UI.
    files: ["src/lib/**"],
    rules: restrictImports(
      ["@/app/**", "@/features/**", "@/components/**", "@/hooks/**", "react-dom", "react-dom/**"],
      "lib holds logic only, so it imports nothing from the UI or the routes.",
      [
        {
          name: "react",
          allowImportNames: ["cache"],
          message: "lib holds logic only, so it uses no React components or hooks.",
        },
      ],
    ),
  },
  {
    files: ["src/hooks/**"],
    rules: restrictImports(
      ["@/app/**", "@/features/**", "@/components/**"],
      "A hook is shared by components and features, so it imports only lib and other hooks.",
    ),
  },
  {
    files: ["src/components/**"],
    rules: restrictImports(
      ["@/app/**", "@/features/**"],
      "components are shared by features, so they import only hooks and lib.",
    ),
  },
  {
    files: ["src/components/ui/**"],
    rules: restrictImports(
      ["@/app/**", "@/features/**", "@/components/shell/**", "@/components/markdown/**"],
      "ui holds the building blocks the rest of components are made of, so it imports none of them.",
    ),
  },
  ...FEATURES.map((feature) => ({
    files: [`src/features/${feature}/**`],
    rules: restrictImports(
      [
        "@/app/**",
        ...FEATURES.filter((other) => other !== feature).map((other) => `@/features/${other}/**`),
      ],
      "A feature never imports another feature. What two of them need belongs in components or lib.",
    ),
  })),
  // The public home page is shown to strangers, so neither it nor its routes may reach anything
  // that reads GitHub, the session or the repository's files. The sign-in address is only a path.
  {
    files: ["src/features/site/**", "src/app/(site)/**"],
    rules: restrictImports(
      [
        ...FEATURES.filter((other) => other !== "site").map((other) => `@/features/${other}/**`),
        "@/lib/github/**",
        "@/lib/authoring/**",
        "@/lib/catalog/load",
        "next/headers",
        "server-only",
      ],
      "The public home page reads nothing private, and imports no other feature.",
      [
        ...["config", "gate", "session", "viewer", "github"].map((name) => ({
          name: `@/lib/auth/${name}`,
          message: "The public home page reads nothing private.",
        })),
      ],
    ),
  },
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Written by the end-to-end tests.
    "test-results/**",
    "playwright-report/**",
  ]),
  {
    ...jsdoc.configs["flat/recommended-typescript-error"],
    files: ["**/*.{ts,tsx,mts}"],
  },
  {
    files: ["**/*.{ts,tsx,mts}"],
    rules: requireJsdoc,
  },
  // Plain JavaScript files describe their types in JSDoc, so they use the preset that
  // requires parameter and return types.
  {
    ...jsdoc.configs["flat/recommended-typescript-flavor-error"],
    files: ["**/*.{js,mjs,cjs}"],
  },
  {
    files: ["**/*.{js,mjs,cjs}"],
    rules: requireJsdoc,
  },
  {
    files: ["**/*.{ts,tsx,mts,js,mjs,cjs}"],
    rules: functionStyle,
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [upwardImports] }],
    },
  },
  ...layers,
  // Size budgets, counted in lines of code: every function carries a JSDoc block, so comments and
  // blank lines would push a well documented file over for the wrong reason. A file with more
  // than one reason to change should be split before it reaches these limits.
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/**/*.test.{ts,tsx}"],
    rules: {
      "max-lines": ["error", { max: 300, skipBlankLines: true, skipComments: true }],
      "max-lines-per-function": ["error", { max: 80, skipBlankLines: true, skipComments: true }],
    },
  },
  // The scripts have the same budgets as the app: a check that CI runs deserves the same care as the
  // code it checks. A script that the Vitest runs as a test, such as the screenshot pages, is
  // limited as a test is.
  {
    files: ["scripts/**/*.{js,mjs,ts,tsx}", "e2e/**/*.{mjs,ts}"],
    ignores: ["scripts/**/*.test.mjs", "scripts/**/*.shots.tsx"],
    rules: {
      "max-lines": ["error", { max: 300, skipBlankLines: true, skipComments: true }],
      "max-lines-per-function": ["error", { max: 80, skipBlankLines: true, skipComments: true }],
    },
  },
  // A test file is long when it has many cases. A `describe` is one long function, so it is not
  // limited, and the file limit is a little higher.
  {
    files: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.mjs", "scripts/**/*.shots.tsx"],
    rules: { "max-lines": ["error", { max: 400, skipBlankLines: true, skipComments: true }] },
  },
  // These functions are longer than 80 lines for a reason that splitting would not remove:
  // a component whose length is its markup and the effects that belong together, or a check that
  // reads one list in order. Each was weighed when the limit was added. Add a file here only with
  // a reason, and prefer splitting it.
  {
    files: ["src/lib/markdown/diagram-svg.ts"],
    rules: { "max-lines-per-function": "off" },
  },
  // Deprecated APIs are only editor hints to the compiler, so this rule is what makes them fail.
  {
    files: ["**/*.{ts,tsx,mts}"],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: { "@typescript-eslint/no-deprecated": "error" },
  },
  // Last, so it overrides any formatting rule enabled above.
  prettier,
]);

export default eslintConfig;
