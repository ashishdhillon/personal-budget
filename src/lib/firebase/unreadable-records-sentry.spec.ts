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
// many records.
function captureEach(...reports: { key: string; uid: string }[]): void {
  for (const { key, uid } of reports) {
    captureUnreadableRecords(new Error("bad shape"), [key], uid);
  }
}

describe("captureUnreadableRecords through the Sentry SDK", () => {
  it("sends an event for each record broken in the same way", async () => {
    captureEach({ key: "r1", uid: "user-a" }, { key: "r2", uid: "user-a" });
    await vi.waitFor(() => {
      expect(events.map((event) => event.extra?.["recordKeys"])).toEqual([
        ["r1"],
        ["r2"],
      ]);
    });
  });

  it("sends an event for each user with the same record key", async () => {
    captureEach({ key: "r3", uid: "user-b" }, { key: "r3", uid: "user-c" });
    await vi.waitFor(() => {
      expect(events.map((event) => event.user?.id)).toEqual([
        "user-b",
        "user-c",
      ]);
    });
  });

  it("includes the error the record failed with", async () => {
    captureEach({ key: "r4", uid: "user-d" });
    await vi.waitFor(() => {
      expect(events[0]?.exception?.values?.[0]?.value).toContain("bad shape");
    });
  });
});
