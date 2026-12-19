"use client";

import { PageBreadcrumb } from "@/components/breadcrumb/PageBreadcrumb";
import { PROFILE_SETTINGS_COPY } from "@/components/profile/copy";
import { DataBackupCard } from "@/components/profile/DataBackupCard";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export interface ProfileSettingsViewProps {
  displayName: string;
  email: string;
  initials: string;
  onExportData: () => Promise<string>;
  onRestoreData: (fileText: string) => Promise<void>;
  onSignOut: () => void;
}

export function ProfileSettingsView({
  displayName,
  email,
  initials,
  onExportData,
  onRestoreData,
  onSignOut,
}: ProfileSettingsViewProps) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8">
      <PageBreadcrumb current={PROFILE_SETTINGS_COPY.title} />
      <h1 className="text-2xl font-semibold tracking-tight">
        {PROFILE_SETTINGS_COPY.title}
      </h1>

      <Card className="flex flex-col items-center gap-3 p-6">
        <p className="text-xs font-semibold tracking-widest text-muted-foreground">
          {PROFILE_SETTINGS_COPY.accountEyebrow}
        </p>
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-xl font-bold text-primary-foreground">
          {initials}
        </div>
        <div className="text-center">
          <p className="font-semibold">{displayName}</p>
          <p className="text-sm text-muted-foreground">{email}</p>
        </div>
        <Button type="button" variant="outline" onClick={onSignOut}>
          {PROFILE_SETTINGS_COPY.signOutButton}
        </Button>
      </Card>

      <DataBackupCard onExport={onExportData} onRestore={onRestoreData} />
    </div>
  );
}
