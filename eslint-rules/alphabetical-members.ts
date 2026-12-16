import type { TSESTree } from "@typescript-eslint/utils";
import { AST_NODE_TYPES } from "@typescript-eslint/utils";

import { createRule } from "./create-rule.ts";

type Member = TSESTree.Property | TSESTree.TSEnumMember;

function keyName(member: Member): string | undefined {
  const key = member.type === AST_NODE_TYPES.Property ? member.key : member.id;
  if (member.type === AST_NODE_TYPES.Property && member.computed)
    return undefined;
  if (key.type === AST_NODE_TYPES.Identifier) return key.name;
  return key.type === AST_NODE_TYPES.Literal &&
    (typeof key.value === "string" || typeof key.value === "number")
    ? String(key.value)
    : undefined;
}

function compare(a: string, b: string): number {
  // `numeric` sorts digit runs by value, so integer keys (`9`, `10`) read in
  // the order JS iterates them.
  return a.localeCompare(b, "en", { numeric: true });
}

/** True for an object literal that is (part of) an `as const` expression. */
function isInAsConst(node: TSESTree.ObjectExpression): boolean {
  let current: TSESTree.Node = node;
  while (
    current.parent.type === AST_NODE_TYPES.Property ||
    current.parent.type === AST_NODE_TYPES.ArrayExpression ||
    current.parent.type === AST_NODE_TYPES.ObjectExpression
  )
    current = current.parent;
  const { parent } = current;
  return (
    parent.type === AST_NODE_TYPES.TSAsExpression &&
    parent.typeAnnotation.type === AST_NODE_TYPES.TSTypeReference &&
    parent.typeAnnotation.typeName.type === AST_NODE_TYPES.Identifier &&
    parent.typeAnnotation.typeName.name === "const"
  );
}

/**
 * True when an enum member's value does not depend on its position: a string
 * literal (or template without substitutions) initializer.
 */
function hasStringValue(member: TSESTree.TSEnumMember): boolean {
  const init = member.initializer;
  if (init === undefined) return false;
  if (init.type === AST_NODE_TYPES.Literal)
    return typeof init.value === "string";
  return (
    init.type === AST_NODE_TYPES.TemplateLiteral &&
    init.expressions.length === 0
  );
}

/**
 * Where order carries no meaning, keep it alphabetical so concurrent additions
 * land in different places instead of conflicting at the end. Covers
 * string-valued enum members and the keys of `as const` objects (copy objects
 * included). Enums with any implicit, numeric or computed member are skipped:
 * there order sets the values. The sort is offered as an editor suggestion, not
 * an auto-fix, because order can still be meaningful at runtime
 * (`Object.values`, `Object.entries`); where it is, disable the rule on that
 * line with a reason.
 */
export const alphabeticalMembers = createRule({
  name: "alphabetical-members",
  meta: {
    type: "suggestion",
    hasSuggestions: true,
    docs: {
      description:
        "Require enum members and `as const` object keys in alphabetical order.",
    },
    messages: {
      sort: "Sort the members alphabetically.",
      unsorted: "`{{name}}` should come before `{{previous}}` (alphabetical).",
    },
    schema: [],
  },
  create(context) {
    const { sourceCode } = context;

    function check(
      container: TSESTree.Node,
      members: readonly (Member | TSESTree.SpreadElement)[],
    ): void {
      // A spread makes order meaningful (later keys override earlier ones).
      if (
        members.some((member) => member.type === AST_NODE_TYPES.SpreadElement)
      )
        return;
      const named = members as readonly Member[];
      const names = named.map(keyName);
      if (names.some((name) => name === undefined)) return;
      const keys = names as string[];
      const outOfOrder = keys.findIndex(
        (name, index) => index > 0 && compare(keys[index - 1] ?? "", name) > 0,
      );
      if (outOfOrder === -1) return;
      const between = sourceCode
        .getCommentsInside(container)
        .filter(
          (comment) =>
            !named.some(
              (member) =>
                comment.range[0] >= member.range[0] &&
                comment.range[1] <= member.range[1],
            ),
        );
      const sorted = [...named].sort((a, b) =>
        compare(keyName(a) ?? "", keyName(b) ?? ""),
      );
      const member = named[outOfOrder];
      if (member === undefined) return;
      context.report({
        node: member,
        messageId: "unsorted",
        data: { name: keys[outOfOrder], previous: keys[outOfOrder - 1] },
        suggest:
          between.length > 0
            ? []
            : [
                {
                  messageId: "sort",
                  fix: (fixer) =>
                    named.map((original, index) =>
                      fixer.replaceText(
                        original,
                        sourceCode.getText(sorted[index] ?? original),
                      ),
                    ),
                },
              ],
      });
    }

    return {
      ObjectExpression(node) {
        if (isInAsConst(node)) check(node, node.properties);
      },
      TSEnumBody(node) {
        if (node.members.every(hasStringValue)) check(node, node.members);
      },
    };
  },
});
