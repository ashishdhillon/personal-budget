import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@sentry/nextjs", () => ({
  captureRequestError: vi.fn(),
  init: vi.fn(),
}));

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("instrumentation", () => {
  it("reports the request errors Next.js catches to Sentry", async () => {
    const { captureRequestError } = await import("@sentry/nextjs");

    const { onRequestError } = await import("@/instrumentation");

    expect(onRequestError).toBe(captureRequestError);
  });

  it.each(["nodejs", "edge"])(
    "keeps request data out of events in the %s runtime",
    async (runtime) => {
      vi.stubEnv("NEXT_RUNTIME", runtime);
      vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", "https://a@o1.ingest.sentry.io/1");
      const { init } = await import("@sentry/nextjs");
      const { register } = await import("@/instrumentation");

      await register();

      expect(init).toHaveBeenCalledWith(
        expect.objectContaining({
          dataCollection: {
            cookies: false,
            httpBodies: [],
            httpHeaders: false,
            urlQueryParams: false,
            userInfo: false,
          },
        }),
      );
    },
  );
});
