// `no-restricted-syntax` selectors that statically enforce prose conventions
// from AGENTS.md. ESLint does not merge this rule's array across config
// objects — the last matching config wins — so the test-file block in conventions.ts must
// re-include these general selectors alongside its test-only additions.
export const noRestrictedSyntax = [
  {
    // "No function-style imports": any inline TypeScript import type in type
    // position — both the qualified `import("…").Type` form and the bare
    // `import("…")` form. (Dynamic `await import("…")` for a value is
    // untouched — it is not a TSImportType node.)
    selector: "TSImportType",
    message:
      'No inline import types. Use a module-level `import type { … } from "…"` statement.',
  },
  {
    // "No IIFEs": a function/arrow expression invoked in place.
    selector:
      "CallExpression[callee.type='FunctionExpression'], CallExpression[callee.type='ArrowFunctionExpression']",
    message:
      "No IIFEs. Extract a named helper, or compute the value with a plain expression.",
  },
  {
    // "Never use a bare `title` attribute for information" — on a DOM element
    // it shows late, has no visual cue and never shows on touch. (A `title`
    // prop on a component, such as a dialog's heading, is fine.)
    selector:
      "JSXOpeningElement[name.type='JSXIdentifier'][name.name=/^[a-z]/] > JSXAttribute[name.name='title']",
    message:
      "No bare `title` attribute for information. Use `InfoTooltip` (src/components/info-tooltip/).",
  },
  {
    // "A warning icon is itself the cue": a hazard icon inside InfoTooltip
    // shows beside its info icon, two cues for one tooltip.
    selector:
      "JSXElement[openingElement.name.name='InfoTooltip'] JSXOpeningElement[name.name=/^(TriangleAlert|AlertTriangle|CircleAlert|OctagonAlert)$/]",
    message:
      'No hazard icon inside `InfoTooltip`. Use `variant="warning"`, which shows the warning triangle in place of the info icon.',
  },
  {
    // The page column is set once, in PageContainer, so pages can't drift
    // apart (#955).
    selector:
      "JSXAttribute[name.name='className'] :matches(Literal[value=/\\bmax-w-5xl\\b/], TemplateElement[value.raw=/\\bmax-w-5xl\\b/])",
    message:
      "Wrap the page in `PageContainer` (src/components/app-shell/PageContainer/) instead of setting the page width here.",
  },
  {
    // "Use async/await, not `.then()` chains."
    selector: "CallExpression[callee.property.name='then']",
    message: "Use async/await, not `.then()` chains.",
  },
];

// Stored-schema superset: Realtime Database never stores null, it removes the
// key. A field that only tolerates null therefore rejects the record its own
// writer saved, and the collection read drops that record.
export const storedSchemaNoRestrictedSyntax = [
  ...noRestrictedSyntax,
  {
    selector: "CallExpression[callee.property.name=/^(null|nullable)$/]",
    message:
      "Realtime Database removes a key written as null, so a stored field can't require one. Use `.nullish()` or `.optional()`.",
  },
];

// Story-file superset: the general selectors plus "the only default export is
// the required `export default meta`".
export const storyNoRestrictedSyntax = [
  ...noRestrictedSyntax,
  {
    selector: "ExportDefaultDeclaration > :not(Identifier[name='meta'])",
    message: "A story file's only default export is `export default meta`.",
  },
];

// `no-restricted-imports` likewise does not merge across config objects, so
// the story block repeats the general paths.
export const restrictedImportPaths = [
  {
    // Hover information goes through InfoTooltip, which owns the no-delay,
    // focus/tap and visible-cue requirements.
    name: "@/components/ui/tooltip",
    message:
      "Show hover information with `InfoTooltip` (src/components/info-tooltip/), not the tooltip primitive.",
  },
];

// Test-file superset: the general selectors plus the Vitest test conventions.
export const testNoRestrictedSyntax = [
  ...noRestrictedSyntax,
  {
    // "Use `describe`/`it` from Vitest (not `test`)."
    selector:
      "CallExpression[callee.name='test'], CallExpression[callee.object.name='test']",
    message: "Use `describe`/`it` from Vitest, not `test()`.",
  },
  {
    // "Do not use `.toBeInTheDocument()`."
    selector: "MemberExpression[property.name='toBeInTheDocument']",
    message:
      "Do not use `.toBeInTheDocument()`; use `.toBeDefined()` or check `.textContent`.",
  },
];
