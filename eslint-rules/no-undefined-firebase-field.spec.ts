import { noUndefinedFirebaseField } from "./no-undefined-firebase-field.ts";
import { ruleTester } from "./rule-tester.ts";

const loan = "interface Loan { name: string; rate?: number }";
const errors = [{ messageId: "undefinedField" as const }];

ruleTester.run("no-undefined-firebase-field", noUndefinedFirebaseField, {
  valid: [
    `${loan} function loanToFirebase(loan: Loan) { return { name: loan.name }; }`,
    `${loan} function loanToFirebase(loan: Loan) { return { rate: loan.rate ?? null }; }`,
    `${loan} function loanToFirebase(loan: Loan) { return { ...(loan.rate !== undefined ? { rate: loan.rate } : {}) }; }`,
    `${loan} function loanToFirebase(loan: Loan) { return { ...(loan.rate !== undefined && { rate: loan.rate }) }; }`,
    // A helper strips the unset fields.
    `${loan} declare function definedOnly<T>(value: T): T; function loanToFirebase(loan: Loan) { return definedOnly({ rate: loan.rate }); }`,
    // Not a writer.
    `${loan} function firebaseToLoan(loan: Loan) { return { rate: loan.rate }; }`,
  ],
  invalid: [
    {
      code: `${loan} function loanToFirebase(loan: Loan) { return { name: loan.name, rate: loan.rate }; }`,
      errors,
    },
    {
      code: `${loan} const loanToFirebase = (loan: Loan) => ({ rate: loan.rate });`,
      errors,
    },
    {
      code: `function loanToFirebase({ rate }: { rate: number | undefined }) { return { rate }; }`,
      errors,
    },
    {
      code: `${loan} function loansToFirebase(loans: Loan[]) { return loans.map((loan) => ({ rate: loan.rate })); }`,
      errors,
    },
    {
      // Only `definedOnly` strips unset fields.
      code: `${loan} declare const schema: { parse<T>(value: T): T }; function loanToFirebase(loan: Loan) { return schema.parse({ rate: loan.rate }); }`,
      errors,
    },
    {
      // The helper strips only the outer object.
      code: `${loan} declare function definedOnly<T>(value: T): T; function loanToFirebase(loan: Loan) { return definedOnly({ terms: { rate: loan.rate } }); }`,
      errors,
    },
    {
      code: `function loanToFirebase() { return { rate: undefined }; }`,
      errors,
    },
  ],
});
