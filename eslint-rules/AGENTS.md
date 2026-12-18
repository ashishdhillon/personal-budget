# Local ESLint Rules

This directory is the `local` ESLint plugin: rules written for this repository,
registered in `index.ts` and enabled in `conventions.ts` (which `/eslint.config.js`
spreads in) as `local/<rule-name>`. The `no-restricted-syntax` selectors and
`no-restricted-imports` paths those blocks use live in `restrictions.ts`.
`component-folder-allowlist.ts` is the data `local/component-folder` reads: the
components not yet moved into folders of their own, a list that only shrinks.
A rule here is the favored way to stop a recurring review comment (see
"Preventing Recurrence" in the root `AGENTS.md`).

## Writing a Rule

- One rule per file, `<rule-name>.ts`, exporting a camelCase constant built with
  `createRule` (`create-rule.ts`), with its spec beside it as `<rule-name>.spec.ts`.
  Register it in `index.ts` (alphabetical) and enable it in `conventions.ts`,
  scoped with `files`.
- Name the rule for what it forbids or requires: usually `no-…` or `require-…`, or the convention it keeps (`alphabetical-members`). The rule's
  doc comment says **why** the pattern is a problem; its message says what to do
  instead, in one or two sentences.
- Prefer the syntax tree; reach for type information
  (`ESLintUtils.getParserServices`) only when the syntax alone would misfire,
  such as `String(x)`, which is only a problem when `x` may be nullish.
- Add an auto-fix (`fixable: "code"`) whenever the correction is mechanical and
  safe. Skip the fix, but still report, when it could lose a comment or change
  behavior; offer it as an editor suggestion (`hasSuggestions`) instead when a
  person should decide, such as reordering members.
- Shared JSX helpers (does this function return JSX, which name does it bind)
  live in `jsx-functions.ts`; reuse them instead of re-deriving.
- Files here are TypeScript that Node runs directly (type stripping), so imports
  use the `.ts` extension and only erasable syntax is allowed: no `enum`, no
  `namespace`, no parameter properties.

## Testing a Rule

- Use `ruleTester` from `rule-tester.ts`. It lints each case as
  `fixtures/file.ts`, or as `fixtures/react.tsx` with `filename: "react.tsx"`, with
  full type information from `fixtures/tsconfig.json`.
- Cover the pattern's common shapes as `invalid` cases (with `output` for the
  auto-fix, or `output: null` where none is offered), and the near misses it must
  leave alone as `valid` cases.
- A rule that reads the filesystem around the linted file (`component-folder`,
  `component-companions`) is tested against a scratch tree that its spec builds with
  `mkdtempSync`, and a plain `new RuleTester()`, since it needs no type information.
- Specs run in Vitest's `node` project: `pnpm exec vitest run eslint-rules`.

## Enabling a Rule

- Fix every existing violation in the PR that enables the rule, so `pnpm lint`
  stays at zero warnings. Run `pnpm exec eslint --fix .` for rules with an auto-fix.
- Then point the root `AGENTS.md` prose at the rule, trimming what the rule fully covers.
