import "./rule-tester.ts";

import path from "node:path";

import { RuleTester } from "@typescript-eslint/rule-tester";

import { noRelativeImports } from "./no-relative-imports.ts";

// A syntax-only rule: no type information, so any file path will do.
const ruleTester = new RuleTester();

// The fixtures directory stands in for the alias root (`src`).
const aliasRoot = path.join(import.meta.dirname, "fixtures");
const options = [{ aliasRoot }] as const;
const nested = path.join(aliasRoot, "lib/money/file.ts");

ruleTester.run("no-relative-imports", noRelativeImports, {
  valid: [
    { code: 'import { a } from "@/lib/a";', options },
    { code: 'import { a } from "react";', options },
    { code: 'import "./globals.css";', options },
    { code: 'import styles from "../card.module.scss";', options },
    {
      // Out of the alias root, so there is no alias form to require.
      code: 'import { a } from "../../../outside";',
      filename: nested,
      options,
    },
  ],
  invalid: [
    {
      code: 'import { a } from "./a";',
      filename: path.join(aliasRoot, "file.ts"),
      options,
      errors: [{ messageId: "relative" }],
      output: 'import { a } from "@/a";',
    },
    {
      code: 'import { a } from "../money-format/a";',
      filename: nested,
      options,
      errors: [{ messageId: "relative" }],
      output: 'import { a } from "@/lib/money-format/a";',
    },
    {
      // A bare `..` names the parent directory's index.
      code: 'import { a } from "..";',
      filename: nested,
      options,
      errors: [{ messageId: "relative" }],
      output: 'import { a } from "@/lib";',
    },
    {
      code: 'export { a } from "./a"; export * from "./b";',
      filename: nested,
      options,
      errors: [{ messageId: "relative" }, { messageId: "relative" }],
      output:
        'export { a } from "@/lib/money/a"; export * from "@/lib/money/b";',
    },
    {
      code: 'const m = await import("./a"); vi.mock("./b");',
      filename: nested,
      options,
      errors: [{ messageId: "relative" }, { messageId: "relative" }],
      output:
        'const m = await import("@/lib/money/a"); vi.mock("@/lib/money/b");',
    },
  ],
});
