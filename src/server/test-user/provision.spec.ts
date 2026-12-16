import { FirebaseAuthError } from "firebase-admin/auth";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase/admin", () => ({
  getAdminApp: vi.fn(),
  getAdminAuth: vi.fn(),
  getAdminDatabase: vi.fn(),
}));

import {
  getAdminApp,
  getAdminAuth,
  getAdminDatabase,
} from "@/lib/firebase/admin";
import { STAGING_DATABASE_URL } from "@/server/test-user/gate";
import { provisionTestUser } from "@/server/test-user/provision";
import { buildProfiles } from "@/server/test-user/staging-profiles";

const createCustomToken = vi.fn();
const createUser = vi.fn();
const ref = vi.fn();
const set = vi.fn();

function setAdminDatabaseUrl(databaseURL: string): void {
  vi.mocked(getAdminApp).mockReturnValue({ options: { databaseURL } } as never);
}

beforeEach(() => {
  vi.clearAllMocks();
  createCustomToken.mockResolvedValue("custom-token");
  createUser.mockResolvedValue({});
  ref.mockReturnValue({ set });
  setAdminDatabaseUrl(STAGING_DATABASE_URL);
  vi.mocked(getAdminAuth).mockReturnValue({
    createCustomToken,
    createUser,
  } as never);
  vi.mocked(getAdminDatabase).mockReturnValue({ ref } as never);
});

describe("provisionTestUser", () => {
  it("mints a token for the reserved uid", async () => {
    await expect(provisionTestUser("walk-1", "keep")).resolves.toBe(
      "custom-token",
    );
    expect(createCustomToken).toHaveBeenCalledExactlyOnceWith(
      "local-test:walk-1",
    );
  });

  it("does nothing when the Admin app was created for another project", async () => {
    setAdminDatabaseUrl("https://other-default-rtdb.firebaseio.com");
    await expect(provisionTestUser("walk-1", "sample")).rejects.toThrow(
      "not on staging",
    );
    expect(
      [createUser, createCustomToken, ref].map((f) => f.mock.calls),
    ).toEqual([[], [], []]);
  });

  it("creates the user without a password", async () => {
    await provisionTestUser("walk-1", "keep");
    expect(createUser).toHaveBeenCalledExactlyOnceWith({
      uid: "local-test:walk-1",
      displayName: "walk-1",
      email: "walk-1@local.staging.test",
      emailVerified: true,
    });
  });

  it.each(["uid-already-exists", "email-already-exists"])(
    "carries on when creation fails with %s",
    async (code) => {
      createUser.mockRejectedValue(
        new FirebaseAuthError({ code, message: "exists" }),
      );
      await expect(provisionTestUser("walk-1", "keep")).resolves.toBe(
        "custom-token",
      );
    },
  );

  it("rethrows any other creation failure", async () => {
    const failure = new FirebaseAuthError({
      code: "insufficient-permission",
      message: "no access",
    });
    createUser.mockRejectedValue(failure);
    await expect(provisionTestUser("walk-1", "keep")).rejects.toBe(failure);
  });

  it("writes only under the test user's own path", async () => {
    await provisionTestUser("walk-1", "sample");
    expect(ref.mock.calls).toEqual([["/users/local-test:walk-1"]]);
  });

  it("replaces the data with the seed's active profile for sample", async () => {
    await provisionTestUser("walk-1", "sample");
    expect(set).toHaveBeenCalledExactlyOnceWith(buildProfiles().active);
  });

  it("clears the data for empty", async () => {
    await provisionTestUser("walk-1", "empty");
    expect(set).toHaveBeenCalledExactlyOnceWith({});
  });

  it("leaves the data alone for keep", async () => {
    await provisionTestUser("walk-1", "keep");
    expect(ref).not.toHaveBeenCalled();
  });
});
