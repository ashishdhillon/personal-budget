import { alphabeticalMembers } from "./alphabetical-members.ts";
import { ruleTester } from "./rule-tester.ts";

ruleTester.run("alphabetical-members", alphabeticalMembers, {
  valid: [
    'enum Tier { Investment = "investment", Reserve = "reserve" }',
    "const COPY = { body: 'b', title: 't' } as const;",
    "const COPY = { nested: { a: 1, b: 2 }, title: 't' } as const;",
    // Not `as const`: order is free.
    "const options = { title: 't', body: 'b' };",
    // A spread makes order meaningful.
    "const base = { a: 1 }; const COPY = { z: 1, ...base, b: 2 } as const;",
    // Integer keys in numeric order, the order JS iterates them.
    'const STATUS_LABELS = { 9: "nine", 10: "ten" } as const;',
    // Implicit numeric values: order sets the values.
    "enum Level { Low, Medium, High }",
    // A member derived from another: order sets the values.
    "enum Derived { B = 1, A = B + 1 }",
    // One numeric member is enough to leave the enum alone.
    'enum Mixed { Z = "z", A = 0 }',
  ],
  invalid: [
    {
      code: 'enum Tier { Reserve = "reserve", Investment = "investment" }',
      errors: [
        {
          messageId: "unsorted",
          data: { name: "Investment", previous: "Reserve" },
          suggestions: [
            {
              messageId: "sort",
              output:
                'enum Tier { Investment = "investment", Reserve = "reserve" }',
            },
          ],
        },
      ],
    },
    {
      code: "const COPY = { title: 't', body: (n: number) => `${n}` } as const;",
      errors: [
        {
          messageId: "unsorted",
          data: { name: "body", previous: "title" },
          suggestions: [
            {
              messageId: "sort",
              output:
                "const COPY = { body: (n: number) => `${n}`, title: 't' } as const;",
            },
          ],
        },
      ],
    },
    {
      code: "const COPY = { a: { d: 1, c: 2 } } as const;",
      errors: [
        {
          messageId: "unsorted",
          data: { name: "c", previous: "d" },
          suggestions: [
            {
              messageId: "sort",
              output: "const COPY = { a: { c: 2, d: 1 } } as const;",
            },
          ],
        },
      ],
    },
    {
      // A comment between members: reported, with no suggestion.
      code: "const COPY = {\n  // the heading\n  title: 't',\n  body: 'b',\n} as const;",
      errors: [{ messageId: "unsorted", suggestions: [] }],
    },
  ],
});
