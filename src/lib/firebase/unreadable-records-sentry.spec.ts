import * as Sentry from "@sentry/nextjs";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { captureUnreadableRecords } from "@/lib/firebase/unreadable-records";

// Runs the real SDK with its default integrations: its `Dedupe` drops an event
// that looks the same as the one before, which a mocked `captureException`
// can't show. `beforeSend` returns null, so nothing is ever sent.
const events: Sentry.ErrorEvent[] = [];

beforeAll(() => {
  Sentry.init({
    beforeSend: (event) => {
      events.push(event);
      return null;
    },
    dsn: "https://public@sentry.invalid/1",
    transport: () => ({
      flush: () => Promise.resolve(true),
      send: () => Promise.resolve({}),
    }),
  });
});

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  events.length = 0;
  vi.restoreAllMocks();
});

afterAll(async () => {
  await Sentry.close();
});

// Each error has the same message and stack, as when one shape change breaks
// many records. Waits for each event before capturing the next: the SDK
// processes events asynchronously and can otherwise deliver them out of order.
async function captureEach(
  ...reports: { key: string; uid: string }[]
): Promise<void> {
  for (const [index, { key, uid }] of reports.entries()) {
    captureUnreadableRecords(new Error("bad shape"), [key], uid);
    await vi.waitFor(() => {
      expect(events).toHaveLength(index + 1);
    });
  }
}

describe("captureUnreadableRecords through the Sentry SDK", () => {
  it("sends an event for each record broken in the same way", async () => {
    await captureEach(
      { key: "r1", uid: "user-a" },
      { key: "r2", uid: "user-a" },
    );
    expect(events.map((event) => event.extra?.["recordKeys"])).toEqual([
      ["r1"],
      ["r2"],
    ]);
  });

  it("sends an event for each user with the same record key", async () => {
    await captureEach(
      { key: "r3", uid: "user-b" },
      { key: "r3", uid: "user-c" },
    );
    expect(events.map((event) => event.user?.id)).toEqual(["user-b", "user-c"]);
  });

  it("includes the error the record failed with", async () => {
    await captureEach({ key: "r4", uid: "user-d" });
    expect(events[0]?.exception?.values?.[0]?.value).toContain("bad shape");
  });
});
