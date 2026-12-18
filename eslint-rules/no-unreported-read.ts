import type { TSESTree } from "@typescript-eslint/utils";
import { AST_NODE_TYPES } from "@typescript-eslint/utils";

import { createRule } from "./create-rule.ts";

const CONVERTER = /^firebaseTo[A-Z]/;
// Reads each setting on its own and reports one it can't read itself.
const REPORTS_ITSELF = new Set(["firebaseToUserSettings"]);
const REPORTING_HELPERS = new Set([
  "parseCollection",
  "readCollection",
  "readOrReport",
]);

/** True for `snapshot.val()`, also through `!`, `?.`, a logical operator, a ternary or a cast. */
function isStoredValue(node: TSESTree.Node): boolean {
  switch (node.type) {
    case AST_NODE_TYPES.TSAsExpression:
    case AST_NODE_TYPES.TSNonNullExpression:
      return isStoredValue(node.expression);
    case AST_NODE_TYPES.ChainExpression:
      return isStoredValue(node.expression);
    case AST_NODE_TYPES.ConditionalExpression:
      return isStoredValue(node.consequent) || isStoredValue(node.alternate);
    case AST_NODE_TYPES.LogicalExpression:
      return isStoredValue(node.left) || isStoredValue(node.right);
    case AST_NODE_TYPES.CallExpression:
      return (
        node.arguments.length === 0 &&
        node.callee.type === AST_NODE_TYPES.MemberExpression &&
        node.callee.property.type === AST_NODE_TYPES.Identifier &&
        node.callee.property.name === "val"
      );
    default:
      return false;
  }
}

function isInReportingHelper(node: TSESTree.Node): boolean {
  let parent = node.parent;
  while (parent) {
    if (
      parent.type === AST_NODE_TYPES.CallExpression &&
      parent.callee.type === AST_NODE_TYPES.Identifier &&
      REPORTING_HELPERS.has(parent.callee.name)
    )
      return true;
    parent = parent.parent;
  }
  return false;
}

/**
 * A stored record can be malformed. Converting one outside the helpers that
 * report it either crashes the read or, once someone catches the error, hides
 * the record; casting a stored value skips the check altogether.
 */
export const noUnreportedRead = createRule({
  name: "no-unreported-read",
  meta: {
    type: "problem",
    docs: {
      description:
        "Require stored records to be read through the helpers that report one that can't be read.",
    },
    messages: {
      cast: "Don't cast a stored value. Pass it to `parseCollection`, `readCollection` or `storedCollection` (@/lib/firebase/schema/parse-collection), or to a converter in `readOrReport` (@/lib/firebase/read-or-report).",
      convert:
        "Use `{{name}}` inside `parseCollection` or `readCollection` (@/lib/firebase/schema/parse-collection) or `readOrReport` (@/lib/firebase/read-or-report), which report a record that can't be read.",
    },
    schema: [],
  },
  create(context) {
    function checkConverter(node: TSESTree.Node): void {
      if (
        node.type !== AST_NODE_TYPES.Identifier ||
        !CONVERTER.test(node.name) ||
        REPORTS_ITSELF.has(node.name) ||
        isInReportingHelper(node)
      )
        return;
      context.report({
        node,
        messageId: "convert",
        data: { name: node.name },
      });
    }

    return {
      CallExpression(node) {
        checkConverter(node.callee);
        node.arguments.forEach(checkConverter);
      },
      TSAsExpression(node) {
        if (
          node.typeAnnotation.type !== AST_NODE_TYPES.TSUnknownKeyword &&
          isStoredValue(node.expression)
        )
          context.report({ node, messageId: "cast" });
      },
    };
  },
});
