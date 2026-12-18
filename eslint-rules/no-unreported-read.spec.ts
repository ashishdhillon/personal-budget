import { noUnreportedRead } from "./no-unreported-read.ts";
import { ruleTester } from "./rule-tester.ts";

const cast = [{ messageId: "cast" as const }];
const convert = [{ messageId: "convert" as const }];

ruleTester.run("no-unreported-read", noUnreportedRead, {
  valid: [
    'parseCollection("goals", snapshot.val(), firebaseToGoal);',
    'parseCollection("goals", value, (id, e) => firebaseToGoal(id, ledgerId, e));',
    'readCollection("goals", snapshot.val(), firebaseToGoal);',
    "readOrReport(id, () => firebaseToGoal(id, snapshot.val()));",
    "firebaseToUserSettings({ posture: snapshot.val() });",
    "const value = snapshot.val() as unknown;",
    "const value = input.val(1) as string;",
    "const value = other() as string;",
  ],
  invalid: [
    { code: "firebaseToGoal(id, snapshot.val());", errors: convert },
    {
      code: "try { firebaseToGoal(id, entry); } catch {}",
      errors: convert,
    },
    { code: "entries.map(firebaseToGoal);", errors: convert },
    { code: "const a = snapshot.val() as Goals;", errors: cast },
    { code: "const a = (snapshot.val() ?? {}) as Goals;", errors: cast },
    { code: "const a = (snapshot.val() || {}) as Goals;", errors: cast },
    {
      code: "const a = (snapshot.exists() && snapshot.val()) as Goals;",
      errors: cast,
    },
    { code: "const a = snapshot?.val() as Goals;", errors: cast },
    {
      code: "const a = (snapshot.exists() ? snapshot.val() : {}) as Goals;",
      errors: cast,
    },
    { code: "const a = snapshot.val()! as Goals;", errors: cast },
    { code: "const a = snapshot.val() as unknown as Goals;", errors: cast },
  ],
});
