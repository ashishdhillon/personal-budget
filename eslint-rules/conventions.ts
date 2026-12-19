import path from "node:path";

import type { TSESLint } from "@typescript-eslint/utils";

import { componentFolderAllowlist } from "./component-folder-allowlist.ts";
import { localPlugin } from "./index.ts";
import {
  noRestrictedSyntax,
  restrictedImportPaths,
  storedSchemaNoRestrictedSyntax,
  storyNoRestrictedSyntax,
  testNoRestrictedSyntax,
} from "./restrictions.ts";

const fetchApiMessage =
  "Call the API through fetchApi (@/services/api-fetch), which counts the records the server couldn't read.";

/**
 * The config blocks that enforce this repo's code conventions (AGENTS.md), in
 * the order `eslint.config.js` spreads them: core-rule restrictions, then the
 * `local/*` rules, then the test-file overrides that must win over both.
 */
export const conventionConfigs: TSESLint.FlatConfig.ConfigArray = [
  // Core ESLint and typescript-eslint rules that enforce the prose code-style
  // conventions in AGENTS.md, which review used to catch by eye. The AGENTS.md
  // prose points at these rules: the rule is the source of truth.
  {
    files: [
      "eslint-rules/**/*.ts",
      "scripts/**/*.{ts,tsx}",
      "src/**/*.{ts,tsx}",
      "*.{ts,tsx}",
    ],
    rules: {
      // "Use module-level `import type`." Auto-fixes value imports of
      // type-only bindings into a separate `import type` statement.
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "separate-type-imports" },
      ],
      "@typescript-eslint/no-import-type-side-effects": "error",
      "no-restricted-syntax": ["error", ...noRestrictedSyntax],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { paths: restrictedImportPaths }],
      // "Named exports, not default exports" — Next.js special files and the
      // story `meta` (blocks below) are the exceptions.
      "no-restricted-exports": [
        "error",
        {
          restrictDefaultExports: {
            defaultFrom: true,
            direct: true,
            named: true,
            namedFrom: true,
            namespaceFrom: true,
          },
        },
      ],
    },
  },
  {
    // Next.js requires a default export from its special route files
    // (`page.dev.tsx` is the dev-only page extension; see next.config.ts), and
    // Redux slice files keep their reducer as the default export.
    files: [
      "src/app/**/{default,error,forbidden,global-error,global-not-found,layout,loading,not-found,page,template,unauthorized}.tsx",
      "src/app/**/{default,error,forbidden,global-error,global-not-found,layout,loading,not-found,page,template,unauthorized}.dev.tsx",
      // Metadata files (icons, images, sitemap, robots, manifest).
      "src/app/**/{apple-icon,icon,opengraph-image,sitemap,twitter-image}.{ts,tsx}",
      "src/app/{manifest,robots}.ts",
      "src/**/*-slice.ts",
    ],
    rules: {
      "no-restricted-exports": "off",
    },
  },
  {
    files: ["src/components/info-tooltip/**"],
    rules: {
      "no-restricted-imports": "off",
    },
  },
  {
    // Stories render from mock fixtures alone: no Firebase, data services or
    // runtime providers (types and the plain schema enums are fine).
    files: ["src/**/*.stories.tsx"],
    rules: {
      "no-restricted-exports": "off",
      "no-restricted-imports": [
        "error",
        {
          paths: restrictedImportPaths,
          patterns: [
            {
              regex:
                "^(firebase|firebase-admin|@tanstack/react-query|react-redux|next/navigation)(/.*)?$|^@/(services|hooks|store)(/.*)?$",
              allowTypeImports: true,
              message:
                "Stories use mock fixtures only: no Firebase, data services, hooks, stores or router.",
            },
          ],
        },
      ],
      "no-restricted-syntax": ["error", ...storyNoRestrictedSyntax],
    },
  },
  {
    // An `/api` response can name records the server couldn't read; fetchApi
    // counts them for the app shell's notice, so client code never calls fetch
    // itself. The server, and fetchApi itself, are exempt.
    files: ["src/**/*.{ts,tsx}"],
    ignores: [
      "src/app/api/**",
      "src/lib/auth/verify-session-cookie.ts",
      "src/server/**",
      "src/services/api-fetch.ts",
      "src/**/*.spec.{ts,tsx}",
      "src/**/*-tests/**",
    ],
    rules: {
      "no-restricted-globals": [
        "error",
        { message: fetchApiMessage, name: "fetch" },
      ],
      "no-restricted-properties": [
        "error",
        { message: fetchApiMessage, object: "window", property: "fetch" },
        { message: fetchApiMessage, object: "globalThis", property: "fetch" },
      ],
    },
  },
  {
    // The schemas that read stored records. Request schemas elsewhere may use
    // null, which JSON keeps.
    files: ["src/lib/firebase/schema/**/*.ts"],
    rules: {
      "no-restricted-syntax": ["error", ...storedSchemaNoRestrictedSyntax],
    },
  },
  // This repository's own rules (eslint-rules/, registered as `local/*`). Each
  // one turns a piece of recurring review feedback into a lint error: see
  // "Preventing Recurrence" in AGENTS.md before adding prose for a pattern a
  // rule could catch instead.
  {
    files: [
      "eslint-rules/**/*.ts",
      "scripts/**/*.{ts,tsx}",
      "src/**/*.{ts,tsx}",
      "*.{ts,tsx}",
    ],
    plugins: { local: localPlugin },
    rules: {
      "local/alphabetical-members": "error",
      "local/component-props-interface": "error",
      "local/no-capitalized-jsx-helper": "error",
      "local/no-immediate-return": "error",
      "local/no-nullish-string-conversion": "error",
      "local/no-screaming-case-jsx": "error",
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: { local: localPlugin },
    rules: {
      "local/no-ad-hoc-date-format": "error",
      "local/no-relative-imports": [
        "error",
        { aliasRoot: path.join(import.meta.dirname, "..", "src") },
      ],
    },
  },
  {
    // The dates module is where date formatting and parsing lives; tests,
    // stories and fixtures build known instants from literal inputs. The
    // staging seed profiles are fixtures that Node runs directly, so they
    // can't import the dates module.
    files: [
      "src/lib/calendar-day.ts",
      "src/lib/dates/**",
      "src/**/*.spec.{ts,tsx}",
      "src/**/*.stories.tsx",
      "src/**/*-tests/**",
      "src/**/fixtures.{ts,tsx}",
      "src/server/test-user/staging-profiles.ts",
      "src/server/test-user/staging-reconciliations.ts",
    ],
    rules: {
      "local/no-ad-hoc-date-format": "off",
    },
  },
  {
    // Transitional (#804): open PR #790 rewrites the lines around this file's
    // `createdAt` timestamp. Move it onto `@/lib/dates` and drop this block
    // once #790 merges.
    files: ["src/lib/firebase/schema/budget-ledger-transactions.ts"],
    rules: {
      "local/no-ad-hoc-date-format": "off",
    },
  },
  {
    // Stored records are read through the helpers that report a bad one. The
    // schema modules define those converters and build on each other's; tests
    // read data they wrote themselves.
    files: ["src/**/*.{ts,tsx}"],
    ignores: [
      "src/lib/firebase/schema/**",
      "src/**/*.spec.{ts,tsx}",
      "src/**/*-tests/**",
    ],
    plugins: { local: localPlugin },
    rules: {
      "local/no-unreported-read": "error",
    },
  },
  {
    // runUserDataTransaction is the one place a transaction over a user's
    // whole data is made.
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/services/user-data-transaction.ts"],
    plugins: { local: localPlugin },
    rules: {
      "local/require-user-data-transaction": "error",
    },
  },
  {
    // Each component lives in a folder of its own name (AGENTS.md, "File
    // Organization"). ShadCN's generated ui/ keeps its flat layout; stories,
    // specs and their split folders belong to a component, not components of
    // their own. Unmoved components wait on the shrinking allowlist.
    files: ["src/components/**/*.tsx"],
    ignores: [
      "src/components/ui/**",
      "src/**/*.spec.tsx",
      "src/**/*.stories.tsx",
      "src/**/*-stories/**",
      "src/**/*-tests/**",
    ],
    plugins: { local: localPlugin },
    rules: {
      "local/component-companions": "error",
      "local/component-folder": [
        "error",
        {
          allowlist: componentFolderAllowlist,
          root: path.join(import.meta.dirname, ".."),
        },
      ],
    },
  },
  // A component that can't have one of its companions (a context provider
  // with nothing to render, say) turns local/component-companions off for its
  // file in a block of its own here, with the reason. Never disable it inline,
  // which would tempt disabling local/component-folder with it.
  {
    files: ["src/**/copy.ts", "src/**/*.copy.ts"],
    plugins: { local: localPlugin },
    rules: {
      "local/copy-file-exports": "error",
    },
  },
  {
    files: ["src/**/*.spec.{ts,tsx}"],
    plugins: { local: localPlugin },
    rules: {
      "local/require-rtl-cleanup": "error",
    },
  },
  // Test files get the general selectors plus the Vitest test-only conventions.
  // This block follows the general one so it wins for spec/test files (the
  // array rule does not merge across configs).
  {
    files: [
      "scripts/**/*.spec.{ts,tsx}",
      "src/**/*.spec.{ts,tsx}",
      "src/**/*.test.{ts,tsx}",
      "src/**/*-tests/**/*.{ts,tsx}",
    ],
    rules: {
      "no-restricted-syntax": ["error", ...testNoRestrictedSyntax],
    },
  },
  {
    // "Use the `.spec.ts` / `.spec.tsx` extension (not `.test.ts`)."
    files: ["**/*.test.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...testNoRestrictedSyntax,
        {
          selector: "Program",
          message: "Name test files `*.spec.ts(x)`, not `*.test.ts(x)`.",
        },
      ],
    },
  },
];
