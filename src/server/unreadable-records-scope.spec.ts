import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { reportUnreadableRecord } from "@/lib/firebase/unreadable-records";
import {
  collectUnreadableRecords,
  findUnreadableRecords,
  REPORT_INTERVAL_MS,
} from "@/server/unreadable-records-scope";

const { captureException } = vi.hoisted(() => ({ captureException: vi.fn() }));

vi.mock("@sentry/nextjs", () => ({ captureException }));

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  captureException.mockReset();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

// The scope remembers what it reported per user, so each test uses its own uid.
async function readBadRecords(uid: string, ...keys: string[]): Promise<void> {
  await collectUnreadableRecords(uid, () => {
    for (const key of keys) reportUnreadableRecord(key, new Error("bad"));
  });
}

describe("collectUnreadableRecords", () => {
  it("reports all of a request's records as one event naming the user", async () => {
    const first = new Error("first");
    await collectUnreadableRecords("uid-group", () => {
      reportUnreadableRecord("ledger-1", first);
      reportUnreadableRecord("ledger-2", new Error("second"));
      reportUnreadableRecord("ledger-1", new Error("again"));
    });
    expect(captureException).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ stack: first.stack }),
      {
        extra: { recordCount: 2, recordKeys: ["ledger-1", "ledger-2"] },
        fingerprint: ["unreadable-record"],
        tags: { dataIssue: "unreadable-record" },
        user: { id: "uid-group" },
      },
    );
  });

  it("reports nothing when every record read", async () => {
    await readBadRecords("uid-none");
    expect(captureException).not.toHaveBeenCalled();
  });

  it("collects the keys of the records the work couldn't read", async () => {
    const { keys } = await collectUnreadableRecords("uid-keys", () => {
      reportUnreadableRecord("ledger-1", new Error("bad"));
    });
    expect([...keys]).toEqual(["ledger-1"]);
  });

  it("keeps the records of two requests handled at once apart", async () => {
    const gate = Promise.withResolvers<undefined>();
    const read = (uid: string, key: string) =>
      collectUnreadableRecords(uid, async () => {
        await gate.promise;
        reportUnreadableRecord(key, new Error("bad"));
      });
    const requests = [
      read("uid-both-a", "ledger-a"),
      read("uid-both-b", "ledger-b"),
    ];
    gate.resolve(undefined);
    const collected = await Promise.all(requests);
    expect(collected.map(({ keys }) => [...keys])).toEqual([
      ["ledger-a"],
      ["ledger-b"],
    ]);
  });

  it("returns the work's result", async () => {
    const { result } = await collectUnreadableRecords("uid-result", () => 42);
    expect(result).toBe(42);
  });

  it("still reports the records when the work throws", async () => {
    await expect(
      collectUnreadableRecords("uid-throw", () => {
        reportUnreadableRecord("ledger-1", new Error("bad"));
        throw new Error("Ledger not found");
      }),
    ).rejects.toThrow("Ledger not found");
    expect(captureException).toHaveBeenCalledOnce();
  });

  it("doesn't report a record again for the same user within the interval", async () => {
    await readBadRecords("uid-repeat", "ledger-1");
    await readBadRecords("uid-repeat", "ledger-1");
    expect(captureException).toHaveBeenCalledOnce();
  });

  it("reports the same record for another user", async () => {
    await readBadRecords("uid-other-a", "ledger-1");
    await readBadRecords("uid-other-b", "ledger-1");
    expect(captureException).toHaveBeenCalledTimes(2);
  });

  it("reports the record again once the interval has passed", async () => {
    vi.useFakeTimers();
    await readBadRecords("uid-later", "ledger-1");
    vi.advanceTimersByTime(REPORT_INTERVAL_MS);
    await readBadRecords("uid-later", "ledger-1");
    expect(captureException).toHaveBeenCalledTimes(2);
  });

  it("sends the error of a record it names, not of one already reported", async () => {
    await readBadRecords("uid-error", "ledger-1");
    const second = new Error("second");
    await collectUnreadableRecords("uid-error", () => {
      reportUnreadableRecord("ledger-1", new Error("first"));
      reportUnreadableRecord("ledger-2", second);
    });
    expect(captureException).toHaveBeenLastCalledWith(
      expect.objectContaining({ stack: second.stack }),
      expect.objectContaining({
        extra: { recordCount: 1, recordKeys: ["ledger-2"] },
      }),
    );
  });

  it("still collects a record it doesn't report again", async () => {
    await readBadRecords("uid-still", "ledger-1");
    const { keys } = await collectUnreadableRecords("uid-still", () => {
      reportUnreadableRecord("ledger-1", new Error("bad"));
    });
    expect(keys.size).toBe(1);
  });
});

describe("findUnreadableRecords", () => {
  it("names only the records its own work couldn't read", async () => {
    let found: ReadonlySet<string> = new Set();
    await collectUnreadableRecords("uid-part", async () => {
      reportUnreadableRecord("ledger-1", new Error("bad"));
      ({ keys: found } = await findUnreadableRecords("uid-part", () => {
        reportUnreadableRecord("ledger-2", new Error("bad"));
      }));
    });
    expect([...found]).toEqual(["ledger-2"]);
  });

  it("passes them on to the request it is part of", async () => {
    const { keys } = await collectUnreadableRecords("uid-pass", () =>
      findUnreadableRecords("uid-pass", () => {
        reportUnreadableRecord("ledger-1", new Error("bad"));
      }),
    );
    expect([...keys]).toEqual(["ledger-1"]);
  });

  it("passes on a record read after another read has failed", async () => {
    const gate = Promise.withResolvers<undefined>();
    const { keys } = await collectUnreadableRecords("uid-late", async () => {
      const readSlowly = async () => {
        await gate.promise;
        reportUnreadableRecord("ledger-1", new Error("bad"));
      };
      let reading: Promise<void> | undefined;
      await findUnreadableRecords("uid-late", () => {
        reading = readSlowly();
        return Promise.all([reading, Promise.reject(new Error("refused"))]);
      }).catch(() => undefined);
      gate.resolve(undefined);
      await reading;
    });
    expect([...keys]).toEqual(["ledger-1"]);
  });

  it("reports them itself outside a request", async () => {
    await findUnreadableRecords("uid-alone", () => {
      reportUnreadableRecord("ledger-1", new Error("bad"));
    });
    expect(captureException).toHaveBeenCalledOnce();
  });

  it("passes them on even when its work throws", async () => {
    const { keys } = await collectUnreadableRecords("uid-part-throw", () =>
      findUnreadableRecords("uid-part-throw", () => {
        reportUnreadableRecord("ledger-1", new Error("bad"));
        throw new Error("read refused");
      }).catch(() => undefined),
    );
    expect([...keys]).toEqual(["ledger-1"]);
  });
});
