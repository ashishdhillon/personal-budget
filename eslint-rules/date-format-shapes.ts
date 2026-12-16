import type { TSESTree } from "@typescript-eslint/utils";
import { AST_NODE_TYPES } from "@typescript-eslint/utils";
import type ts from "typescript";

/**
 * Syntax shapes for `local/no-ad-hoc-date-format`: which methods format a
 * date, which read a part of one, and where a value ends up in a string.
 */

export const FORMAT_METHODS = new Set([
  "toDateString",
  "toGMTString",
  "toISOString",
  "toJSON",
  "toLocaleDateString",
  "toLocaleString",
  "toLocaleTimeString",
  "toString",
  "toTimeString",
  "toUTCString",
]);

export const INTL_DATE_FORMATS = new Set([
  "DateTimeFormat",
  "RelativeTimeFormat",
]);

export const PART_GETTERS = new Set(
  [
    "Date",
    "Day",
    "FullYear",
    "Hours",
    "Milliseconds",
    "Minutes",
    "Month",
    "Seconds",
  ].flatMap((part) => [`get${part}`, `getUTC${part}`]),
);

/** Number methods that write a number out as a string. */
const NUMBER_TO_STRING = new Set([
  "toFixed",
  "toLocaleString",
  "toPrecision",
  "toString",
]);

/**
 * Arithmetic with a literal that keeps a date part a date field
 * (`d.getMonth() + 1`, `d.getFullYear() % 100`). A `-`, a `*`, or arithmetic
 * with another value makes a duration or an index (`a.getFullYear() -
 * b.getFullYear()`, `d.getHours() * 60 + d.getMinutes()`), so the climb stops
 * there, as it does at a comparison.
 */
const FIELD_ARITHMETIC = new Set(["%", "+", "/"]);

/** Wrappers a value passes through unchanged: `x?.y()`, `x!`, `x as T`. */
const TRANSPARENT = new Set<AST_NODE_TYPES>([
  AST_NODE_TYPES.ChainExpression,
  AST_NODE_TYPES.TSAsExpression,
  AST_NODE_TYPES.TSNonNullExpression,
  AST_NODE_TYPES.TSSatisfiesExpression,
  AST_NODE_TYPES.TSTypeAssertion,
]);

/** A member's name: `d.toISOString` and `d["toISOString"]` alike. */
export function memberName(node: TSESTree.Node): string | undefined {
  if (node.type !== AST_NODE_TYPES.MemberExpression) return undefined;
  const { property } = node;
  if (!node.computed && property.type === AST_NODE_TYPES.Identifier)
    return property.name;
  return property.type === AST_NODE_TYPES.Literal &&
    typeof property.value === "string"
    ? property.value
    : undefined;
}

/** A union's members, or the type itself: `Date | undefined` → `Date`, `undefined`. */
export function typeParts(type: ts.Type): readonly ts.Type[] {
  return type.isUnion() ? type.types : [type];
}

export function isIdentifier(node: TSESTree.Node, name: string): boolean {
  return node.type === AST_NODE_TYPES.Identifier && node.name === name;
}

/**
 * True when `node`'s value is written into a string or rendered as text: a
 * template literal slot (not a tagged template's), a JSX child (not an
 * attribute, so `key={d.getFullYear()}` is fine), a `String()` argument, the receiver of a
 * number's `.toString()`, `.toFixed()`, `.toPrecision()` or
 * `.toLocaleString()`, or the right side of a `+=` onto a string.
 */
export function isStringSlot(
  node: TSESTree.Node,
  isStringLike: (node: TSESTree.Node) => boolean,
): boolean {
  const { parent } = node;
  if (parent === undefined) return false;
  switch (parent.type) {
    case AST_NODE_TYPES.AssignmentExpression:
      return (
        parent.operator === "+=" &&
        parent.right === node &&
        isStringLike(parent.left)
      );
    case AST_NODE_TYPES.CallExpression:
      return (
        isIdentifier(parent.callee, "String") && parent.arguments[0] === node
      );
    case AST_NODE_TYPES.MemberExpression: {
      const method = memberName(parent);
      return (
        parent.object === node &&
        method !== undefined &&
        NUMBER_TO_STRING.has(method)
      );
    }
    case AST_NODE_TYPES.JSXExpressionContainer:
      return (
        parent.parent.type === AST_NODE_TYPES.JSXElement ||
        parent.parent.type === AST_NODE_TYPES.JSXFragment
      );
    case AST_NODE_TYPES.TemplateLiteral:
      return parent.parent.type !== AST_NODE_TYPES.TaggedTemplateExpression;
    default:
      return false;
  }
}

/**
 * Climbs from a date-part value through what keeps it a date field: the
 * wrappers above, arithmetic with a literal, a `??` or `||` fallback, and a
 * ternary branch. Returns `"string"` when a `+` joins it to a string
 * (`d.getFullYear() + "-" + …`), `undefined` when it stops being a date field
 * (a comparison, a duration or an index), and otherwise the outermost node.
 */
export function climbDateField(
  node: TSESTree.Node,
  isStringLike: (node: TSESTree.Node) => boolean,
): TSESTree.Node | "string" | undefined {
  let current = node;
  for (;;) {
    const { parent } = current;
    if (parent === undefined) return current;
    if (parent.type === AST_NODE_TYPES.BinaryExpression) {
      if (parent.operator === "+" && isStringLike(parent)) return "string";
      const other = parent.left === current ? parent.right : parent.left;
      if (
        !FIELD_ARITHMETIC.has(parent.operator) ||
        other.type !== AST_NODE_TYPES.Literal
      )
        return undefined;
    } else if (
      !TRANSPARENT.has(parent.type) &&
      !(
        parent.type === AST_NODE_TYPES.LogicalExpression &&
        parent.operator !== "&&"
      ) &&
      !(
        parent.type === AST_NODE_TYPES.ConditionalExpression &&
        parent.test !== current
      )
    ) {
      return current;
    }
    current = parent;
  }
}
