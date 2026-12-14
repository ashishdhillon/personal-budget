// What a test user's data is set to on sign-in: cleared, replaced with the
// sample data, or left as it is.
export const TEST_USER_STARTS = ["empty", "keep", "sample"] as const;

export type TestUserStart = (typeof TEST_USER_STARTS)[number];

export function isTestUserStart(value: unknown): value is TestUserStart {
  return TEST_USER_STARTS.some((start) => start === value);
}
