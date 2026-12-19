import type { TSESTree } from "@typescript-eslint/utils";
import { AST_NODE_TYPES, ESLintUtils } from "@typescript-eslint/utils";
import ts from "typescript";

import { createRule } from "./create-rule.ts";

function mayBeUndefined(type: ts.Type): boolean {
  const parts = type.isUnion() ? type.types : [type];
  return parts.some((part) => (part.flags & ts.TypeFlags.Undefined) !== 0);
}

// `definedOnly` strips the unset fields of the object it is given.
function isStripped(object: TSESTree.Node): boolean {
  return (
    object.parent?.type === AST_NODE_TYPES.CallExpression &&
    object.parent.callee.type === AST_NODE_TYPES.Identifier &&
    object.parent.callee.name === "definedOnly"
  );
}

function isInFirebaseWriter(node: TSESTree.Node): boolean {
  for (
    let current = node;
    current.type !== AST_NODE_TYPES.Program;
    current = current.parent
  ) {
    const id =
      current.type === AST_NODE_TYPES.FunctionDeclaration ||
      current.type === AST_NODE_TYPES.VariableDeclarator
        ? current.id
        : undefined;
    if (
      id?.type === AST_NODE_TYPES.Identifier &&
      id.name.endsWith("ToFirebase")
    )
      return true;
  }
  return false;
}

/**
 * Realtime Database refuses a whole write when any field in it is `undefined`,
 * and an optional field's type (`rate?: number`) accepts `undefined`, so type
 * checking can't catch it. Flags a field that may be `undefined` in an object
 * built by a `*ToFirebase` function, unless it is passed straight to
 * `definedOnly`, which strips unset fields. A spread, or a field assigned to an
 * object afterwards, isn't checked.
 */
export const noUndefinedFirebaseField = createRule({
  name: "no-undefined-firebase-field",
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow a field that may be undefined in what a `*ToFirebase` function writes.",
    },
    messages: {
      undefinedField:
        "Realtime Database refuses a write with an `undefined` field. Leave the field out when it is unset: `...(value !== undefined ? { field: value } : {})`.",
    },
    schema: [],
  },
  create(context) {
    const services = ESLintUtils.getParserServices(context);
    return {
      "ObjectExpression > Property"(node: TSESTree.Property) {
        if (
          isStripped(node.parent) ||
          !isInFirebaseWriter(node) ||
          !mayBeUndefined(services.getTypeAtLocation(node.value))
        )
          return;
        context.report({ node, messageId: "undefinedField" });
      },
    };
  },
});
