import { noCapitalizedJsxHelper } from "./no-capitalized-jsx-helper.ts";
import { ruleTester } from "./rule-tester.ts";

const filename = "react.tsx";

ruleTester.run("no-capitalized-jsx-helper", noCapitalizedJsxHelper, {
  valid: [
    {
      code: "interface RowProps { a: number } function Row({ a }: RowProps) { return <p>{a}</p>; } const x = <Row a={1} />;",
      filename,
    },
    {
      code: "function renderRow(a: number, b: number) { return <p>{a + b}</p>; } renderRow(1, 2);",
      filename,
    },
    {
      // An array of elements built with map is not a function.
      code: "declare const rows: { name: string }[]; const Items = rows.map((row, index) => <li key={index}>{row.name}</li>);",
      filename,
    },
    {
      // A forwardRef render function takes `(props, ref)`, also inside memo.
      code: "import { forwardRef, memo } from 'react'; interface InputProps { a: number } const Input = memo(forwardRef<HTMLInputElement, InputProps>((props, ref) => <input ref={ref} />));",
      filename,
    },
    {
      code: "import { forwardRef } from 'react'; interface InputProps { a: number } const Input = forwardRef<HTMLInputElement, InputProps>((props, ref) => <input ref={ref} />);",
      filename,
    },
    {
      code: "function Total(a: number, b: number) { return a + b; } Total(1, 2);",
      filename,
    },
    { code: "const n = Number('1'); const s = String(n);", filename },
  ],
  invalid: [
    {
      // useCallback returns the function it wraps.
      code: "import { useCallback } from 'react'; const RenderRow = useCallback((r: number, i: number) => <li key={i}>{r}</li>, []);",
      filename,
      errors: [{ messageId: "params", data: { name: "RenderRow", count: 2 } }],
    },
    {
      code: "function Row() { return <p />; } const x = Row();",
      filename,
      errors: [{ messageId: "called", data: { name: "Row" } }],
    },
    {
      code: "import type { ReactNode } from 'react'; declare function Header(props: { title: string }): ReactNode; const x = Header({ title: 'a' });",
      filename,
      errors: [{ messageId: "called", data: { name: "Header" } }],
    },
    {
      code: "function Row(label: string, amount: number) { return <p>{label}{amount}</p>; }",
      filename,
      errors: [{ messageId: "params", data: { name: "Row", count: 2 } }],
    },
    {
      code: "const Row = (label: string, amount: number) => <p>{label}{amount}</p>;",
      filename,
      errors: [{ messageId: "params", data: { name: "Row", count: 2 } }],
    },
  ],
});
