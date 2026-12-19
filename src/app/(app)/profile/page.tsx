"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { ProfileSettingsView } from "@/components/profile";
import { useAuth } from "@/hooks/use-auth";
import { fetchApi } from "@/services/api-fetch";
import { signOut } from "@/services/auth";
import { downloadDataExport } from "@/services/data-export";
import { restoreDataExport } from "@/services/data-restore";

function deriveInitials(displayName: string, email: string): string {
  if (displayName.trim() !== "") {
    const words = displayName.trim().split(/\s+/);
    return words
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("");
  }
  return email[0]?.toUpperCase() ?? "";
}

export default function ProfilePage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();

  if (loading || !user) {
    return null;
  }

  const displayName = user.displayName ?? "";
  const email = user.email ?? "";
  const initials = deriveInitials(displayName, email);

  async function handleRestoreData(fileText: string) {
    await restoreDataExport(fileText);
    // Live subscriptions follow the restored data on their own; figures
    // loaded through the API are refetched.
    await queryClient.invalidateQueries();
  }

  async function handleSignOut() {
    try {
      await fetchApi("/api/auth/session", { method: "DELETE" });
    } finally {
      await signOut();
      router.push("/sign-in");
    }
  }

  return (
    <ProfileSettingsView
      displayName={displayName}
      email={email}
      initials={initials}
      onExportData={downloadDataExport}
      onRestoreData={handleRestoreData}
      onSignOut={() => void handleSignOut()}
    />
  );
}
