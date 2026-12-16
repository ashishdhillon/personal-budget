import type { TSESTree } from "@typescript-eslint/utils";
import { AST_NODE_TYPES, ESLintUtils } from "@typescript-eslint/utils";
import ts from "typescript";

import { createRule } from "./create-rule.ts";
import {
  climbDateField,
  FORMAT_METHODS,
  INTL_DATE_FORMATS,
  isIdentifier,
  isStringSlot,
  memberName,
  PART_GETTERS,
  typeParts,
} from "./date-format-shapes.ts";

interface NoAdHocDateFormatOptions {
  /** Where the named formatters and parsers live, for the message. */
  datesModule: string;
}

/**
 * Hand-rolled date formatting and parsing drifts: the same "YYYY-MM-DD" helper
 * gets rewritten per file, and UTC-vs-local mistakes hide in each copy. All
 * date formatting and parsing goes through named formatters and parsers in
 * one module (exempt from this rule), so flags elsewhere: `Date` string
 * methods (`toISOString`, `toLocaleDateString`, …), `Intl.DateTimeFormat`,
 * `Date.parse`, `new Date(someString)`, a `Date` coerced to a string, and
 * date parts (`getFullYear()`, …) written into a string or rendered as JSX
 * text, directly or through
 * one variable assigned once (`const m = d.getMonth() + 1; \`${m}\``).
 *
 * It catches drift, not deliberate evasion: parts passed through a helper
 * (`pad(d.getMonth())`), an array `.join()` or a chain of variables are not
 * followed, nor are aliased or reflective calls (`Date.prototype.….call`).
 */
export const noAdHocDateFormat = createRule<
  [Partial<NoAdHocDateFormatOptions>],
  "coerce" | "format" | "intl" | "parse" | "parts"
>({
  name: "no-ad-hoc-date-format",
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Require date formatting and parsing to go through named formatters and parsers.",
    },
    messages: {
      coerce:
        "Turning a date into a string ad hoc. Use (or add) a named formatter in `{{datesModule}}`.",
      format:
        "`.{{method}}()` formats a date ad hoc. Use (or add) a named formatter in `{{datesModule}}`.",
      intl: "Create date formatters in `{{datesModule}}`, not ad hoc.",
      parse:
        "Parsing a date from a string ad hoc. Use (or add) a named parser in `{{datesModule}}`.",
      parts:
        "Building a date string from its parts by hand. Use (or add) a named formatter in `{{datesModule}}`.",
    },
    defaultOptions: [{ datesModule: "@/lib/dates" }],
    schema: [
      {
        type: "object",
        properties: { datesModule: { type: "string" } },
        additionalProperties: false,
      },
    ],
  },
  create(context, [options]) {
    const datesModule = options.datesModule ?? "@/lib/dates";
    const services = ESLintUtils.getParserServices(context);

    // Any union member counts, so `d?.toISOString()` on a `Date | undefined`
    // and `new Date(s ?? 0)` on a `string | number` are caught too.
    function isDate(node: TSESTree.Node): boolean {
      return typeParts(services.getTypeAtLocation(node)).some(
        (part) => part.getSymbol()?.name === "Date",
      );
    }

    function isStringLike(node: TSESTree.Node): boolean {
      return typeParts(services.getTypeAtLocation(node)).some(
        (part) => (part.flags & ts.TypeFlags.StringLike) !== 0,
      );
    }

    function feedsString(node: TSESTree.Node): boolean {
      const top = climbDateField(node, isStringLike);
      return (
        top === "string" ||
        (top !== undefined && isStringSlot(top, isStringLike))
      );
    }

    // A part written into a string directly, or through one variable that is
    // assigned only at its declaration.
    function partFeedsString(node: TSESTree.Node): boolean {
      const top = climbDateField(node, isStringLike);
      if (top === "string") return true;
      if (top === undefined) return false;
      if (isStringSlot(top, isStringLike)) return true;
      const declarator = top.parent;
      if (
        declarator?.type !== AST_NODE_TYPES.VariableDeclarator ||
        declarator.init !== top
      )
        return false;
      return context.sourceCode
        .getDeclaredVariables(declarator)
        .some(
          (variable) =>
            variable.references.filter((reference) => reference.isWrite())
              .length === 1 &&
            variable.references.some(
              (reference) =>
                reference.isRead() && feedsString(reference.identifier),
            ),
        );
    }

    function report(
      node: TSESTree.Node,
      messageId: "coerce" | "intl" | "parse" | "parts",
    ): void {
      context.report({ node, messageId, data: { datesModule } });
    }

    function isIntlDateFormat(callee: TSESTree.Node): boolean {
      const name = memberName(callee);
      return (
        name !== undefined &&
        INTL_DATE_FORMATS.has(name) &&
        callee.type === AST_NODE_TYPES.MemberExpression &&
        isIdentifier(callee.object, "Intl")
      );
    }

    return {
      CallExpression(node) {
        const { callee } = node;
        const method = memberName(callee);
        if (isIntlDateFormat(callee)) {
          report(node, "intl");
          return;
        }
        if (
          method === undefined ||
          callee.type !== AST_NODE_TYPES.MemberExpression
        )
          return;
        if (method === "parse" && isIdentifier(callee.object, "Date")) {
          report(node, "parse");
        } else if (
          method === "stringify" &&
          isIdentifier(callee.object, "JSON") &&
          node.arguments[0] !== undefined &&
          isDate(node.arguments[0])
        ) {
          report(node.arguments[0], "coerce");
        } else if (FORMAT_METHODS.has(method) && isDate(callee.object)) {
          context.report({
            node: callee.property,
            messageId: "format",
            data: { datesModule, method },
          });
        } else if (
          PART_GETTERS.has(method) &&
          isDate(callee.object) &&
          partFeedsString(node)
        ) {
          report(node, "parts");
        }
      },
      // `${d}`, `String(d)` and `s += d` write out the date's
      // environment-dependent `toString()`.
      "TemplateLiteral > .expressions, CallExpression[callee.name='String'] > .arguments, AssignmentExpression[operator='+='] > .right"(
        node: TSESTree.Expression,
      ) {
        if (isStringSlot(node, isStringLike) && isDate(node))
          report(node, "coerce");
      },
      "BinaryExpression[operator='+']"(node: TSESTree.BinaryExpression) {
        if (!isStringLike(node)) return;
        for (const operand of [node.left, node.right]) {
          if (isDate(operand)) report(operand, "coerce");
        }
      },
      NewExpression(node) {
        const [first] = node.arguments;
        if (isIntlDateFormat(node.callee)) {
          report(node, "intl");
        } else if (
          isIdentifier(node.callee, "Date") &&
          node.arguments.length === 1 &&
          first !== undefined &&
          isStringLike(first)
        ) {
          report(node, "parse");
        }
      },
    };
  },
});
