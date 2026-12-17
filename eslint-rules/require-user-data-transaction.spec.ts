import { requireUserDataTransaction } from "./require-user-data-transaction.ts";
import { ruleTester } from "./rule-tester.ts";

const header =
  "declare function ref(db: unknown, path: string): unknown;\n" +
  "declare function runTransaction(r: unknown, f: (c: unknown) => unknown, o?: { applyLocally?: boolean }): void;\n" +
  "declare const db: unknown;\n" +
  "declare const uid: string;\n";

ruleTester.run("require-user-data-transaction", requireUserDataTransaction, {
  valid: [
    // Narrower paths are not the user's whole data.
    `${header}runTransaction(ref(db, \`users/\${uid}/budgetLedgerSavingsGoals\`), (c) => c);`,
    `${header}runTransaction(ref(db, "users"), (c) => c);`,
    `${header}runTransaction(ref(db, "users/" + uid + "/ledgers"), (c) => c);`,
    // A path that may change is not followed.
    `${header}let p = \`users/\${uid}\`; p = "other"; runTransaction(ref(db, p), (c) => c);`,
  ],
  invalid: [
    {
      code: `${header}runTransaction(ref(db, \`users/\${uid}\`), (c) => c);`,
      errors: [{ messageId: "useHelper" }],
      output: null,
    },
    {
      // Setting the option is not enough: the helper owns it.
      code: `${header}runTransaction(ref(db, \`users/\${uid}\`), (c) => c, { applyLocally: false });`,
      errors: [{ messageId: "useHelper" }],
      output: null,
    },
    {
      code: `${header}runTransaction(ref(db, "users/" + uid), (c) => c);`,
      errors: [{ messageId: "useHelper" }],
      output: null,
    },
    {
      code: `${header}const r = ref(db, \`users/\${uid}\`);\nrunTransaction(r, (c) => c);`,
      errors: [{ messageId: "useHelper" }],
      output: null,
    },
    {
      code: `${header}const p = \`users/\${uid}\`;\nrunTransaction(ref(db, p), (c) => c);`,
      errors: [{ messageId: "useHelper" }],
      output: null,
    },
  ],
});
