import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  sendPasswordReset,
  signIn,
  signInWithGoogle,
  signOut,
  signUp,
  updateDisplayName,
  updateEmail as serviceUpdateEmail,
  updatePassword as serviceUpdatePassword,
} from "@/services/auth";

vi.mock("firebase/auth", () => ({
  signInWithEmailAndPassword: vi.fn(),
  signInWithPopup: vi.fn(),
  GoogleAuthProvider: vi.fn(function GoogleAuthProvider() {
    return { providerId: "google.com" };
  }),
  createUserWithEmailAndPassword: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  signOut: vi.fn(),
  updateProfile: vi.fn(),
  updateEmail: vi.fn(),
  updatePassword: vi.fn(),
  reauthenticateWithCredential: vi.fn(),
  EmailAuthProvider: {
    credential: vi.fn().mockReturnValue({ type: "mock-credential" }),
  },
}));

vi.mock("@/lib/firebase/client", () => ({
  getClientAuth: vi.fn(() => ({ type: "mock-auth" })),
}));

import {
  createUserWithEmailAndPassword,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateEmail as firebaseUpdateEmail,
  updatePassword as firebaseUpdatePassword,
  updateProfile as firebaseUpdateProfile,
} from "firebase/auth";

import { getClientAuth } from "@/lib/firebase/client";

describe("auth service", () => {
  const mockAuth = { type: "mock-auth" };
  const email = "test@example.com";
  const password = "password123";
  const mockUser = { uid: "uid-1", email } as never;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getClientAuth).mockReturnValue(mockAuth as never);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 200 })),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe("signIn", () => {
    it("calls signInWithEmailAndPassword with auth, email, and password", async () => {
      const mockResult = {
        user: { uid: "uid-1", getIdToken: vi.fn().mockResolvedValue("tok-1") },
      };
      vi.mocked(signInWithEmailAndPassword).mockResolvedValue(
        mockResult as never,
      );

      const result = await signIn(email, password);

      expect(signInWithEmailAndPassword).toHaveBeenCalledWith(
        mockAuth,
        email,
        password,
      );
      expect(result).toBe(mockResult);
    });

    it("establishes the server session with the user's ID token", async () => {
      const mockResult = {
        user: { uid: "uid-1", getIdToken: vi.fn().mockResolvedValue("tok-1") },
      };
      vi.mocked(signInWithEmailAndPassword).mockResolvedValue(
        mockResult as never,
      );

      await signIn(email, password);

      expect(fetch).toHaveBeenCalledWith("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: "tok-1" }),
      });
    });

    it("throws when the session endpoint rejects", async () => {
      const mockResult = {
        user: { uid: "uid-1", getIdToken: vi.fn().mockResolvedValue("tok-1") },
      };
      vi.mocked(signInWithEmailAndPassword).mockResolvedValue(
        mockResult as never,
      );
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(new Response(null, { status: 500 })),
      );

      await expect(signIn(email, password)).rejects.toThrow(
        "Failed to establish session",
      );
    });

    it("signs the client out when the session endpoint rejects", async () => {
      const mockResult = {
        user: { uid: "uid-1", getIdToken: vi.fn().mockResolvedValue("tok-1") },
      };
      vi.mocked(signInWithEmailAndPassword).mockResolvedValue(
        mockResult as never,
      );
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(new Response(null, { status: 500 })),
      );

      await signIn(email, password).catch(() => undefined);

      expect(firebaseSignOut).toHaveBeenCalledWith(mockAuth);
    });

    it("signs the client out when the session request fails to send", async () => {
      const mockResult = {
        user: { uid: "uid-1", getIdToken: vi.fn().mockResolvedValue("tok-1") },
      };
      vi.mocked(signInWithEmailAndPassword).mockResolvedValue(
        mockResult as never,
      );
      vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("down")));

      await signIn(email, password).catch(() => undefined);

      expect(firebaseSignOut).toHaveBeenCalledWith(mockAuth);
    });
  });

  describe("signUp", () => {
    it("calls createUserWithEmailAndPassword with auth, email, and password", async () => {
      const mockResult = {
        user: { uid: "uid-2", getIdToken: vi.fn().mockResolvedValue("tok-2") },
      };
      vi.mocked(createUserWithEmailAndPassword).mockResolvedValue(
        mockResult as never,
      );

      const result = await signUp(email, password);

      expect(createUserWithEmailAndPassword).toHaveBeenCalledWith(
        mockAuth,
        email,
        password,
      );
      expect(result).toBe(mockResult);
    });

    it("establishes the server session with the user's ID token", async () => {
      const mockResult = {
        user: { uid: "uid-2", getIdToken: vi.fn().mockResolvedValue("tok-2") },
      };
      vi.mocked(createUserWithEmailAndPassword).mockResolvedValue(
        mockResult as never,
      );

      await signUp(email, password);

      expect(fetch).toHaveBeenCalledWith("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: "tok-2" }),
      });
    });
  });

  describe("signInWithGoogle", () => {
    it("opens the Google popup with the client auth", async () => {
      const mockResult = {
        user: { uid: "uid-3", getIdToken: vi.fn().mockResolvedValue("tok-3") },
      };
      vi.mocked(signInWithPopup).mockResolvedValue(mockResult as never);

      await signInWithGoogle();

      expect(signInWithPopup).toHaveBeenCalledWith(mockAuth, {
        providerId: "google.com",
      });
    });

    it("establishes the server session with the user's ID token", async () => {
      const mockResult = {
        user: { uid: "uid-3", getIdToken: vi.fn().mockResolvedValue("tok-3") },
      };
      vi.mocked(signInWithPopup).mockResolvedValue(mockResult as never);

      await signInWithGoogle();

      expect(fetch).toHaveBeenCalledWith("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: "tok-3" }),
      });
    });

    it("rethrows the popup error", async () => {
      vi.mocked(signInWithPopup).mockRejectedValue({
        code: "auth/popup-closed-by-user",
      });

      await expect(signInWithGoogle()).rejects.toEqual({
        code: "auth/popup-closed-by-user",
      });
    });

    it("does not establish a session when the popup is rejected", async () => {
      vi.mocked(signInWithPopup).mockRejectedValue({
        code: "auth/popup-closed-by-user",
      });

      await signInWithGoogle().catch(() => undefined);

      expect(fetch).not.toHaveBeenCalled();
    });

    it("rejects when the session endpoint rejects after the popup succeeds", async () => {
      const mockResult = {
        user: { uid: "uid-3", getIdToken: vi.fn().mockResolvedValue("tok-3") },
      };
      vi.mocked(signInWithPopup).mockResolvedValue(mockResult as never);
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(new Response(null, { status: 500 })),
      );

      await expect(signInWithGoogle()).rejects.toThrow(
        "Failed to establish session",
      );
    });

    it("signs the client out when the session endpoint rejects", async () => {
      const mockResult = {
        user: { uid: "uid-3", getIdToken: vi.fn().mockResolvedValue("tok-3") },
      };
      vi.mocked(signInWithPopup).mockResolvedValue(mockResult as never);
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(new Response(null, { status: 500 })),
      );

      await signInWithGoogle().catch(() => undefined);

      expect(firebaseSignOut).toHaveBeenCalledWith(mockAuth);
    });

    it("keeps the session error when the sign-out also fails", async () => {
      const mockResult = {
        user: { uid: "uid-3", getIdToken: vi.fn().mockResolvedValue("tok-3") },
      };
      vi.mocked(signInWithPopup).mockResolvedValue(mockResult as never);
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(new Response(null, { status: 500 })),
      );
      vi.mocked(firebaseSignOut).mockRejectedValueOnce(
        new Error("sign-out failed"),
      );

      await expect(signInWithGoogle()).rejects.toThrow(
        "Failed to establish session",
      );
    });
  });

  describe("sendPasswordReset", () => {
    it("calls sendPasswordResetEmail with auth and email", async () => {
      vi.mocked(sendPasswordResetEmail).mockResolvedValue(undefined);

      await sendPasswordReset(email);

      expect(sendPasswordResetEmail).toHaveBeenCalledWith(mockAuth, email);
    });
  });

  describe("signOut", () => {
    it("calls firebase signOut with auth", async () => {
      vi.mocked(firebaseSignOut).mockResolvedValue(undefined);

      await signOut();

      expect(firebaseSignOut).toHaveBeenCalledWith(mockAuth);
    });
  });

  describe("updateDisplayName", () => {
    it("calls updateProfile with the user and display name", async () => {
      vi.mocked(firebaseUpdateProfile).mockResolvedValue(undefined);

      await updateDisplayName(mockUser, "New Name");

      expect(firebaseUpdateProfile).toHaveBeenCalledWith(mockUser, {
        displayName: "New Name",
      });
    });
  });

  describe("updateEmail", () => {
    it("calls firebase updateEmail with the user and new email", async () => {
      vi.mocked(firebaseUpdateEmail).mockResolvedValue(undefined);

      await serviceUpdateEmail(mockUser, "new@example.com");

      expect(firebaseUpdateEmail).toHaveBeenCalledWith(
        mockUser,
        "new@example.com",
      );
    });
  });

  describe("updatePassword", () => {
    it("throws when user has no email address", async () => {
      const userWithoutEmail = { uid: "uid-1", email: null } as never;

      await expect(
        serviceUpdatePassword(userWithoutEmail, "current", "new"),
      ).rejects.toThrow(
        "Password change is unavailable because this account has no email address.",
      );
    });

    it("re-authenticates then updates the password", async () => {
      vi.mocked(reauthenticateWithCredential).mockResolvedValue(
        undefined as never,
      );
      vi.mocked(firebaseUpdatePassword).mockResolvedValue(undefined);

      await serviceUpdatePassword(mockUser, password, "newPassword123");

      expect(reauthenticateWithCredential).toHaveBeenCalledWith(
        mockUser,
        expect.anything(),
      );
      expect(firebaseUpdatePassword).toHaveBeenCalledWith(
        mockUser,
        "newPassword123",
      );
    });
  });
});
