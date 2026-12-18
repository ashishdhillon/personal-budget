import { existsSync } from "node:fs";
import path from "node:path";

import { createRule } from "./create-rule.ts";

/** The companions missing from a component folder, as names to show. */
function missingCompanions(folder: string, name: string): string[] {
  const missing: string[] = [];
  if (!existsSync(path.join(folder, "index.ts"))) missing.push("index.ts");
  if (!existsSync(path.join(folder, `${name}.stories.tsx`)))
    missing.push(`${name}.stories.tsx`);
  if (
    !existsSync(path.join(folder, `${name}.spec.tsx`)) &&
    !existsSync(path.join(folder, `${name}-tests`))
  )
    missing.push(`${name}.spec.tsx (or ${name}-tests/)`);
  return missing;
}

/**
 * A component without a barrel is imported by its file path, which breaks when
 * it moves; one without stories or a spec ships unreviewed and untested. A
 * component's own file (`Foo/Foo.tsx`, the folder `local/component-folder`
 * requires) needs `index.ts`, `Foo.stories.tsx`, and `Foo.spec.tsx` or
 * `Foo-tests/` beside it.
 *
 * The rule reads the folder on disk when `Foo.tsx` is linted, so an editor
 * shows a stale result until `Foo.tsx` is linted again; `pnpm lint` and CI
 * always read it fresh.
 */
export const componentCompanions = createRule<[], "missing">({
  name: "component-companions",
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Require a component folder to hold its barrel, stories and spec.",
    },
    messages: {
      missing: "The {{name}} component folder is missing {{missing}}.",
    },
    defaultOptions: [],
    schema: [],
  },
  create(context) {
    const file = context.filename;
    const name = path.basename(file, ".tsx");
    const folder = path.dirname(file);

    return {
      Program(node) {
        if (name !== path.basename(folder)) return;
        const missing = missingCompanions(folder, name);
        if (missing.length === 0) return;
        context.report({
          node,
          loc: { column: 0, line: 1 },
          messageId: "missing",
          data: { name, missing: missing.join(", ") },
        });
      },
    };
  },
});
