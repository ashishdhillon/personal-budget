import { noAdHocDateFormat } from "./no-ad-hoc-date-format.ts";
import { ruleTester } from "./rule-tester.ts";

const declare = "declare const d: Date; declare const s: string;";

ruleTester.run("no-ad-hoc-date-format", noAdHocDateFormat, {
  valid: [
    `${declare} const y = d.getFullYear() * 12 + d.getMonth();`,
    `${declare} const later = new Date(d.getTime() + 1000);`,
    `${declare} const first = new Date(d.getFullYear(), d.getMonth(), 1);`,
    "const now = new Date();",
    "const n = 1234; n.toLocaleString();",
    "const fmt = new Intl.NumberFormat('en-US');",
    "declare const o: { toISOString(): string }; o.toISOString();",
    // Arithmetic on parts that never becomes a string.
    `${declare} const months = d.getFullYear() + d.getMonth();`,
    // `.toString()` on something other than a date part.
    `${declare} const t = d.getTime().toString();`,
    // Durations and indexes are not date fields.
    `${declare} declare const start: Date; const label = \`\${d.getFullYear() - start.getFullYear()} years\`;`,
    `${declare} declare const startYear: number; const label = \`\${d.getFullYear() - startYear} years\`;`,
    `${declare} const label = \`\${d.getHours() * 60 + d.getMinutes()} min\`;`,
    `${declare} declare const start: Date; const months = (d.getFullYear() - start.getFullYear()) * 12 + d.getMonth() - start.getMonth(); const label = \`\${months} months\`;`,
    // A variable assigned again is not followed.
    `${declare} let m = d.getMonth(); m = 3; const label = \`\${m}\`;`,
    // A part in a JSX attribute is a value, not rendered text.
    {
      code: `${declare} const row = <li key={d.getFullYear()} />;`,
      filename: "react.tsx",
    },
    // `new Date` from a number or another date is not parsing.
    `${declare} const a = new Date(1000); const b = new Date(d);`,
    // A comparison of a part is a boolean, not a date.
    `${declare} const flag = \`\${d.getMonth() === 0}\`;`,
    // A part kept in a `const` that never reaches a string.
    `${declare} const m = d.getMonth(); const next = m + 1;`,
    // A tagged template may take a date as a value.
    `${declare} declare function tag(parts: TemplateStringsArray, value: Date): string; tag\`\${d}\`;`,
    // Not followed: a helper or an array join (documented gaps).
    `${declare} declare function pad(n: number): string; const m = \`\${pad(d.getMonth())}\`;`,
    `${declare} const key = [d.getFullYear(), d.getMonth()].join("-");`,
  ],
  invalid: [
    {
      // An optional receiver: the type is `Date | undefined`.
      code: "declare const d: Date | undefined; d?.toLocaleDateString();",
      errors: [{ messageId: "format" }],
    },
    {
      // A union argument that may be a string.
      code: "declare const s: string | number; new Date(s);",
      errors: [{ messageId: "parse" }],
    },
    {
      code: `${declare} d.toISOString().slice(0, 10);`,
      errors: [
        {
          messageId: "format",
          data: { datesModule: "@/lib/dates", method: "toISOString" },
        },
      ],
    },
    {
      code: `${declare} d.toLocaleDateString("en-US");`,
      errors: [
        {
          messageId: "format",
          data: { datesModule: "@/lib/dates", method: "toLocaleDateString" },
        },
      ],
    },
    {
      code: `${declare} d.toLocaleString();`,
      errors: [
        {
          messageId: "format",
          data: { datesModule: "@/lib/dates", method: "toLocaleString" },
        },
      ],
    },
    {
      code: "const fmt = new Intl.DateTimeFormat('en-US', { month: 'short' });",
      errors: [{ messageId: "intl" }],
    },
    {
      code: `${declare} new Date(s);`,
      errors: [{ messageId: "parse" }],
    },
    {
      code: `${declare} new Date(\`\${s}T00:00:00\`);`,
      errors: [{ messageId: "parse" }],
    },
    {
      code: `${declare} Date.parse(s);`,
      errors: [{ messageId: "parse" }],
    },
    {
      code: `${declare} const m = String(d.getMonth() + 1).padStart(2, "0");`,
      errors: [{ messageId: "parts" }],
    },
    {
      code: `${declare} const key = \`\${d.getUTCFullYear()}-\${d.getUTCMonth()}\`;`,
      errors: [{ messageId: "parts" }, { messageId: "parts" }],
    },
    {
      // Parts joined to a string with `+`.
      code: `${declare} const key = d.getFullYear() + "-" + (d.getMonth() + 1);`,
      errors: [{ messageId: "parts" }, { messageId: "parts" }],
    },
    {
      code: `${declare} const m = d.getMonth().toString();`,
      errors: [{ messageId: "parts" }],
    },
    {
      // A string on the left of `+`.
      code: `${declare} const m = "-" + d.getMonth();`,
      errors: [{ messageId: "parts" }],
    },
    {
      code: `${declare} const m = String(1 + d.getMonth());`,
      errors: [{ messageId: "parts" }],
    },
    {
      code: `${declare} const m = (d.getMonth() + 1).toFixed(0);`,
      errors: [{ messageId: "parts" }],
    },
    {
      code: `${declare} const ms = \`\${d.getMilliseconds()}\`;`,
      errors: [{ messageId: "parts" }],
    },
    {
      code: `${declare} let key = ""; key += d.getMonth();`,
      errors: [{ messageId: "parts" }],
    },
    {
      // A part kept in a `const`, then written into a string.
      code: `${declare} const y = d.getFullYear(); const m = d.getMonth() + 1; const key = \`\${y}-\${m}\`;`,
      errors: [{ messageId: "parts" }, { messageId: "parts" }],
    },
    {
      code: `${declare} d.toString();`,
      errors: [
        {
          messageId: "format",
          data: { datesModule: "@/lib/dates", method: "toString" },
        },
      ],
    },
    {
      code: `${declare} d.toUTCString(); d.toTimeString(); d.toJSON();`,
      errors: [
        { messageId: "format" },
        { messageId: "format" },
        { messageId: "format" },
      ],
    },
    {
      code: `${declare} const a = \`\${d}\`; const b = String(d); const c = d + "";`,
      errors: [
        { messageId: "coerce" },
        { messageId: "coerce" },
        { messageId: "coerce" },
      ],
    },
    {
      code: `${declare} let t = ""; t += d;`,
      errors: [{ messageId: "coerce" }],
    },
    {
      // An optional receiver, a non-null assertion and a cast.
      code: "declare const od: Date | undefined; const a = `${od?.getMonth()}`; const b = String(od?.getFullYear());",
      errors: [{ messageId: "parts" }, { messageId: "parts" }],
    },
    {
      code: `${declare} const a = \`\${d.getMonth()!}\`; const b = \`\${d.getMonth() as number}\`;`,
      errors: [{ messageId: "parts" }, { messageId: "parts" }],
    },
    {
      // A fallback and a ternary branch.
      code: `${declare} declare const c: boolean; const a = \`\${d.getMonth() ?? 0}\`; const b = \`\${c ? d.getMonth() : 0}\`;`,
      errors: [{ messageId: "parts" }, { messageId: "parts" }],
    },
    {
      code: `${declare} const y = d.getFullYear().toLocaleString();`,
      errors: [{ messageId: "parts" }],
    },
    {
      // A `let` assigned only at its declaration.
      code: `${declare} let m = d.getMonth(); const label = \`\${m}\`;`,
      errors: [{ messageId: "parts" }],
    },
    {
      // Parts rendered as JSX text, directly or through a variable.
      code: `${declare} const m = d.getMonth() + 1; const label = <span>{m}/{d.getDate()}</span>;`,
      filename: "react.tsx",
      errors: [{ messageId: "parts" }, { messageId: "parts" }],
    },
    {
      code: `${declare} const json = JSON.stringify(d);`,
      errors: [{ messageId: "coerce" }],
    },
    {
      // A computed member name.
      code: `${declare} d["toISOString"]();`,
      errors: [
        {
          messageId: "format",
          data: { datesModule: "@/lib/dates", method: "toISOString" },
        },
      ],
    },
    {
      // The `datesModule` option names the module in the message.
      code: `${declare} d.toISOString();`,
      options: [{ datesModule: "@/time" }],
      errors: [
        {
          messageId: "format",
          data: { datesModule: "@/time", method: "toISOString" },
        },
      ],
    },
    {
      // Called without `new`.
      code: "const fmt = Intl.DateTimeFormat('en-US');",
      errors: [{ messageId: "intl" }],
    },
    {
      code: "const rel = new Intl.RelativeTimeFormat('en-US');",
      errors: [{ messageId: "intl" }],
    },
    {
      // `.toString()` after arithmetic.
      code: `${declare} const m = (d.getMonth() + 1).toString().padStart(2, "0");`,
      errors: [{ messageId: "parts" }],
    },
  ],
});
