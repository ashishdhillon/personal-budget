"use client";

import type { User } from "firebase/auth";
import { useRouter } from "next/navigation";

import { hasPasswordProvider } from "@/components/profile/has-password-provider";
import { UserProfileView } from "@/components/profile/UserProfileView";
import {
  signOut,
  updateDisplayName,
  updateEmail,
  updatePassword,
} from "@/services/auth";

interface UserProfileProps {
  user: User;
}

export function UserProfile({ user }: UserProfileProps) {
  const router = useRouter();

  async function handleUpdateDisplayName(displayName: string) {
    await updateDisplayName(user, displayName);
  }

  async function handleUpdateEmail(email: string) {
    await updateEmail(user, email);
  }

  async function handleUpdatePassword(
    currentPassword: string,
    newPassword: string,
  ) {
    await updatePassword(user, currentPassword, newPassword);
  }

  async function handleSignOut() {
    try {
      // eslint-disable-next-line no-restricted-globals -- the session cookie endpoint reads no data
      await fetch("/api/auth/session", { method: "DELETE" });
    } finally {
      await signOut();
      router.push("/sign-in");
    }
  }

  return (
    <UserProfileView
      displayName={user.displayName ?? ""}
      email={user.email ?? ""}
      isPasswordless={!hasPasswordProvider(user.providerData)}
      onUpdateDisplayName={handleUpdateDisplayName}
      onUpdateEmail={handleUpdateEmail}
      onUpdatePassword={handleUpdatePassword}
      onSignOut={handleSignOut}
    />
  );
}
