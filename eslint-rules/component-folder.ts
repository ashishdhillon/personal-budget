import { readdirSync } from "node:fs";
import path from "node:path";

import { createRule } from "./create-rule.ts";

interface ComponentFolderOptions {
  /**
   * Component files not yet moved into their own folder, as paths relative to
   * `root` with `/` separators. A listed file may stay where it is.
   */
  allowlist: readonly string[];
  /**
   * The directory `allowlist` paths are relative to: the repository root. Pass
   * an absolute path; a relative one resolves against ESLint's working
   * directory.
   */
  root: string;
}

/**
 * A component's code, copy, stories and specs scattered among a domain's other
 * files are hard to find and easy to leave behind when the component changes.
 * Each component lives in a folder of its own name (`Foo/Foo.tsx`). Any other
 * `.tsx` in that folder (its `FooView`, a container, a private sub-component)
 * belongs to it and needs no folder of its own. A `.tsx` anywhere else is
 * allowed only while it is on the allowlist, which shrinks as components move.
 * `local/component-companions` checks what the folder holds.
 */
export const componentFolder = createRule<
  [Partial<ComponentFolderOptions>],
  "flat"
>({
  name: "component-folder",
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Require each component to live in a folder of its own name.",
    },
    messages: {
      flat: "Move {{name}} into its own folder: {{target}}, with its index.ts, copy, stories and spec beside it. If it is part of another component (its View, say), move it into that component's folder instead.",
    },
    defaultOptions: [{ allowlist: [], root: "." }],
    schema: [
      {
        type: "object",
        properties: {
          allowlist: { type: "array", items: { type: "string" } },
          root: { type: "string" },
        },
        additionalProperties: false,
      },
    ],
  },
  create(context, [options]) {
    const { allowlist = [], root = "." } = options;
    const rootDir = path.resolve(context.cwd, root);
    const file = context.filename;
    const name = path.basename(file, ".tsx");
    const folder = path.dirname(file);
    const folderName = path.basename(folder);
    const relative = (target: string) =>
      path.relative(rootDir, target).split(path.sep).join("/");

    return {
      Program(node) {
        // The component's own file, or one of its parts beside it.
        if (name === folderName) return;
        // Exact-case match: a case-insensitive filesystem (macOS) would let
        // `dashboard/Dashboard.tsx` pass here and then fail on Linux CI.
        if (readdirSync(folder).includes(`${folderName}.tsx`)) return;
        if (allowlist.includes(relative(file))) return;
        context.report({
          node,
          loc: { column: 0, line: 1 },
          messageId: "flat",
          data: {
            name,
            target: relative(path.join(folder, name, `${name}.tsx`)),
          },
        });
      },
    };
  },
});
