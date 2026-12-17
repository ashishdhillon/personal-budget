import type { TSESLint, TSESTree } from "@typescript-eslint/utils";
import { AST_NODE_TYPES } from "@typescript-eslint/utils";

import { createRule } from "./create-rule.ts";

type SourceCode = Readonly<TSESLint.SourceCode>;

/**
 * `node`, or the initializer of the `const` it names: one step through a
 * variable assigned once, so `const r = ref(…); runTransaction(r, …)` is seen.
 */
function resolved(
  sourceCode: SourceCode,
  node: TSESTree.Node | undefined,
): TSESTree.Node | undefined {
  if (node?.type !== AST_NODE_TYPES.Identifier) return node;
  let scope: TSESLint.Scope.Scope | null = sourceCode.getScope(node);
  while (scope !== null) {
    const variable = scope.set.get(node.name);
    if (variable !== undefined) {
      const [def] = variable.defs;
      return variable.defs.length === 1 &&
        def?.node.type === AST_NODE_TYPES.VariableDeclarator &&
        def.parent?.type === AST_NODE_TYPES.VariableDeclaration &&
        def.parent.kind === "const"
        ? (def.node.init ?? undefined)
        : node;
    }
    scope = scope.upper;
  }
  return node;
}

/** True for `` `users/${uid}` `` or `"users/" + uid`: a user's whole data. */
function isUserRootPath(node: TSESTree.Node | undefined): boolean {
  if (node?.type === AST_NODE_TYPES.TemplateLiteral) {
    return (
      node.expressions.length === 1 &&
      node.quasis[0]?.value.cooked === "users/" &&
      node.quasis[1]?.value.cooked === ""
    );
  }
  return (
    node?.type === AST_NODE_TYPES.BinaryExpression &&
    node.operator === "+" &&
    node.left.type === AST_NODE_TYPES.Literal &&
    node.left.value === "users/" &&
    node.right.type !== AST_NODE_TYPES.Literal
  );
}

/** True for `ref(db, <user root path>)`. */
function isUserRootRef(
  sourceCode: SourceCode,
  node: TSESTree.Node | undefined,
): boolean {
  return (
    node?.type === AST_NODE_TYPES.CallExpression &&
    node.callee.type === AST_NODE_TYPES.Identifier &&
    node.callee.name === "ref" &&
    isUserRootPath(
      resolved(sourceCode, node.arguments[node.arguments.length - 1]),
    )
  );
}

/**
 * A Firebase transaction over `users/${uid}` goes through
 * `runUserDataTransaction` (`src/services/user-data-transaction.ts`), never a
 * bare `runTransaction`. Nothing listens to a user's whole data, so a first
 * pass may see `null` and must hand it back, and the pass must not be shown
 * locally (`applyLocally: false`): shown, every listener under the user
 * briefly sees their data as gone and pages that wait for it unmount,
 * losing their state (#827, #829). The helper owns both, once.
 *
 * Matched by syntax: the ref inline or in a `const`, its path a template or
 * a `"users/" +` concatenation, inline or in a `const`. A ref built by a
 * helper function or with `child()` is not seen.
 */
export const requireUserDataTransaction = createRule({
  name: "require-user-data-transaction",
  meta: {
    type: "problem",
    docs: {
      description:
        "Require runUserDataTransaction for a transaction over a user's whole data.",
    },
    messages: {
      useHelper:
        "Use `runUserDataTransaction` from `@/services/user-data-transaction` for a transaction over `users/${uid}`: it keeps a first pass on an empty cache from showing the user's data as gone.",
    },
    schema: [],
  },
  create(context) {
    const { sourceCode } = context;
    return {
      CallExpression(node) {
        if (
          node.callee.type !== AST_NODE_TYPES.Identifier ||
          node.callee.name !== "runTransaction" ||
          !isUserRootRef(sourceCode, resolved(sourceCode, node.arguments[0]))
        )
          return;
        context.report({ node, messageId: "useHelper" });
      },
    };
  },
});
