import path from "node:path";

import type { TSESTree } from "@typescript-eslint/utils";
import { AST_NODE_TYPES } from "@typescript-eslint/utils";

import { createRule } from "./create-rule.ts";

interface NoRelativeImportsOptions {
  /** The path alias, e.g. `@/`. */
  aliasPrefix: string;
  /**
   * The directory the alias points at. Pass an absolute path: a relative one
   * resolves against ESLint's working directory, so running ESLint from a
   * subdirectory would silently check nothing.
   */
  aliasRoot: string;
  /** Extensions a relative import may keep, e.g. a co-located stylesheet. */
  allowedExtensions: string[];
}

const VITEST_MODULE_METHODS = new Set([
  "doMock",
  "doUnmock",
  "importActual",
  "importMock",
  "mock",
  "unmock",
]);

function isRelative(specifier: string): boolean {
  return (
    specifier === "." ||
    specifier === ".." ||
    specifier.startsWith("./") ||
    specifier.startsWith("../")
  );
}

/** The string-literal module specifier of a `vi.mock("…")`-style call. */
function vitestSpecifier(
  node: TSESTree.CallExpression,
): TSESTree.StringLiteral | undefined {
  const { callee } = node;
  const [first] = node.arguments;
  return callee.type === AST_NODE_TYPES.MemberExpression &&
    callee.object.type === AST_NODE_TYPES.Identifier &&
    callee.object.name === "vi" &&
    callee.property.type === AST_NODE_TYPES.Identifier &&
    VITEST_MODULE_METHODS.has(callee.property.name) &&
    first?.type === AST_NODE_TYPES.Literal &&
    typeof first.value === "string"
    ? first
    : undefined;
}

/**
 * Relative paths break when a file moves and make the same module look
 * different from file to file. Requires the path alias (`@/…`), with an
 * auto-fix, for any relative import that lands inside the alias root.
 * Stylesheets (`./globals.css`) may stay relative, as may a path out of the
 * root (`../next.config`), which has no alias.
 */
export const noRelativeImports = createRule<
  [Partial<NoRelativeImportsOptions>],
  "relative"
>({
  name: "no-relative-imports",
  meta: {
    type: "suggestion",
    fixable: "code",
    docs: {
      description:
        "Require the path alias instead of relative imports (stylesheets excepted).",
    },
    messages: {
      relative:
        'Import "{{specifier}}" through the path alias ("{{aliased}}"), not a relative path.',
    },
    defaultOptions: [
      {
        aliasPrefix: "@/",
        aliasRoot: "src",
        allowedExtensions: [".css", ".scss", ".sass", ".less"],
      },
    ],
    schema: [
      {
        type: "object",
        properties: {
          aliasPrefix: { type: "string" },
          aliasRoot: { type: "string" },
          allowedExtensions: { type: "array", items: { type: "string" } },
        },
        additionalProperties: false,
      },
    ],
  },
  create(context, [options]) {
    const {
      aliasPrefix = "@/",
      aliasRoot = "src",
      allowedExtensions = [],
    } = options;
    const rootDir = path.resolve(context.cwd, aliasRoot);

    function check(source: TSESTree.StringLiteral | null | undefined): void {
      if (!source || !isRelative(source.value)) return;
      if (allowedExtensions.includes(path.extname(source.value))) return;
      const target = path.resolve(path.dirname(context.filename), source.value);
      const fromRoot = path.relative(rootDir, target);
      const insideRoot =
        fromRoot !== "" &&
        !fromRoot.startsWith("..") &&
        !path.isAbsolute(fromRoot);
      // A path out of the alias root has no alias form to require.
      if (!insideRoot) return;
      const aliased = aliasPrefix + fromRoot.split(path.sep).join("/");
      context.report({
        node: source,
        messageId: "relative",
        data: { specifier: source.value, aliased },
        fix: (fixer) => fixer.replaceText(source, JSON.stringify(aliased)),
      });
    }

    return {
      CallExpression(node) {
        check(vitestSpecifier(node));
      },
      ExportAllDeclaration(node) {
        check(node.source);
      },
      ExportNamedDeclaration(node) {
        check(node.source);
      },
      ImportDeclaration(node) {
        check(node.source);
      },
      ImportExpression(node) {
        if (
          node.source.type === AST_NODE_TYPES.Literal &&
          typeof node.source.value === "string"
        )
          check(node.source);
      },
    };
  },
});
