// Where a local test session picks its starting data and signs in. The page
// exists only under `next dev` (see `pageExtensions` in next.config.ts).
export const TEST_USER_PATH = "/test-user";

const TEST_HOST =
  /^([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)\.localhost(?::\d{1,5})?$/;

/**
 * The test user's name from a `<name>.localhost[:port]` Host header, or
 * `undefined` for every other host, plain `localhost` included.
 */
export function testUserNameFromHost(host: string | null): string | undefined {
  return host === null ? undefined : TEST_HOST.exec(host)?.[1];
}
