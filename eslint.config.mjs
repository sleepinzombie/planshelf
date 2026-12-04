/**
 * @file ESLint flat config: Next.js rules, TypeScript rules, documentation rules and the
 * function style used across the codebase. Prettier owns formatting, so the last entry turns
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
  // Last, so it overrides any formatting rule enabled above.
  prettier,
]);

export default eslintConfig;
