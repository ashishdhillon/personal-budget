import { alphabeticalMembers } from "./alphabetical-members.ts";
import { componentCompanions } from "./component-companions.ts";
import { componentFolder } from "./component-folder.ts";
import { componentPropsInterface } from "./component-props-interface.ts";
import { copyFileExports } from "./copy-file-exports.ts";
import { noAdHocDateFormat } from "./no-ad-hoc-date-format.ts";
import { noCapitalizedJsxHelper } from "./no-capitalized-jsx-helper.ts";
import { noImmediateReturn } from "./no-immediate-return.ts";
import { noNullishStringConversion } from "./no-nullish-string-conversion.ts";
import { noRelativeImports } from "./no-relative-imports.ts";
import { noScreamingCaseJsx } from "./no-screaming-case-jsx.ts";
import { noUndefinedFirebaseField } from "./no-undefined-firebase-field.ts";
import { requireRtlCleanup } from "./require-rtl-cleanup.ts";
import { requireUserDataTransaction } from "./require-user-data-transaction.ts";

/** This repository's own ESLint rules, registered as the `local` plugin. */
export const localPlugin = {
  meta: { name: "local" },
  rules: {
    "alphabetical-members": alphabeticalMembers,
    "component-companions": componentCompanions,
    "component-folder": componentFolder,
    "component-props-interface": componentPropsInterface,
    "copy-file-exports": copyFileExports,
    "no-ad-hoc-date-format": noAdHocDateFormat,
    "no-capitalized-jsx-helper": noCapitalizedJsxHelper,
    "no-immediate-return": noImmediateReturn,
    "no-nullish-string-conversion": noNullishStringConversion,
    "no-relative-imports": noRelativeImports,
    "no-screaming-case-jsx": noScreamingCaseJsx,
    "no-undefined-firebase-field": noUndefinedFirebaseField,
    "require-rtl-cleanup": requireRtlCleanup,
    "require-user-data-transaction": requireUserDataTransaction,
  },
};
