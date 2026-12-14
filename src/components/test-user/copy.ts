export const TEST_USER_COPY = {
  description: (name: string) =>
    `This address has its own staging test user, “${name}”. Choose what its data starts as. Other addresses are not affected.`,
  error:
    "Could not sign in as the test user. The dev server's output has the cause.",
  pending: "Signing in…",
  replaceWarning:
    "The first two replace everything this test user has stored. All three sign you in.",
  signInLink: "Use the normal sign-in page",
  startEmpty: "Start empty",
  startKeep: "Keep existing data",
  startSample: "Start with sample data",
  title: "Local test user",
  unavailable: {
    "cross-origin": "The request did not come from this page.",
    "not-development": "Test users work only under `next dev`.",
    "not-staging":
      "The server's or the browser's Firebase config does not point at the staging project.",
    "not-test-host":
      "Test users belong to an address such as http://my-test.localhost:3000. Open this page there, with any name and your server's port.",
  },
  unavailableTitle: "Test user not available",
} as const;
